
import Fuse from "fuse.js";

import type { FAQ } from "../types/entities.js";
import type { AuthorizedCaller } from "../types/caller.js";
import type { SearchFAQsArgs } from "../schemas/tools.schema.js";
import type { DataRepository } from "../repositories/data.repository.js";

import { AuthorizationService } from "./authorization.service.js";
import { serializeFAQ } from "../utils/serializers.js";
import { normalizeSearchText } from "../utils/normalize.js";
import { notFound } from "../utils/errors.js";
import { today } from "../config/clock.js";

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was",
  "were", "i", "my", "me", "we", "our",
  "you", "your", "can", "could", "would",
  "should", "do", "does", "did", "to",
  "of", "for", "in", "on", "at", "and",
  "or", "with", "how", "what", "when",
  "where", "please", "tell", "about",
  "there", "it", "be", "get", "have",
]);

function expandSynonyms(value: string): string {
  return normalizeSearchText(value)
    .replace(
      /\b(move|postpone|rebook|rescheduling|rescheduled)\b/g,
      "reschedule"
    )
    .replace(
      /\b(money back|reimbursement|refunds)\b/g,
      "refund"
    )
    .replace(
      /\b(length|duration|how long)\b/g,
      "duration"
    )
    .replace(
      /\b(holidays?|vacation)\b/g,
      "break"
    )
    .replace(
      /\b(siblings?|brother|sister)\b/g,
      "sibling"
    )
    .replace(
      /\b(program|programmes)\b/g,
      "programme"
    )
    .replace(
      /\b(escalations)\b/g,
      "escalation"
    );
}

function tokenize(value: string): string[] {
  return expandSynonyms(value)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (word) =>
        word.length > 1 &&
        !STOP_WORDS.has(word)
    );
}

export function getCurrentFAQs(
  faqs: FAQ[],
  allowInternal: boolean
): FAQ[] {
  const latest = new Map<string, FAQ>();

  for (const faq of faqs) {
    // Filter privacy before searching or ranking.
    if (
      faq.audience !== "all" &&
      !(allowInternal && faq.audience === "internal")
    ) {
      continue;
    }

    // Ignore policies not yet effective.
    if (faq.updated_at > today()) {
      continue;
    }

    const key = [
      faq.audience,
      normalizeSearchText(faq.question),
    ].join(":");

    const previous = latest.get(key);

    if (
      !previous ||
      faq.updated_at > previous.updated_at
    ) {
      latest.set(key, faq);
    }
  }

  return [...latest.values()];
}

function keywordScore(
  queryTokens: string[],
  faq: FAQ
): number {
  const questionTokens = new Set(
    tokenize(faq.question)
  );

  const answerTokens = new Set(
    tokenize(faq.answer)
  );

  let score = 0;

  for (const token of queryTokens) {
    if (questionTokens.has(token)) {
      score += 3;
    } else if (answerTokens.has(token)) {
      score += 1;
    }
  }

  return score;
}
function hasDistinctiveMatch(
  tokens: string[],
  faq: FAQ
): boolean {
  const sensitiveTerms = [
    "retention",
    "escalation",
    "sla",
  ];

  const faqTokens = new Set(
    tokenize(`${faq.question} ${faq.answer}`)
  );

  return sensitiveTerms.every(
    (term) =>
      !tokens.includes(term) ||
      faqTokens.has(term)
  );
}

export function searchFAQs(
  repository: DataRepository,
  caller: AuthorizedCaller,
  args: SearchFAQsArgs
) {
  const auth = new AuthorizationService(repository);

  const candidates = getCurrentFAQs(
    repository.getFAQs(),
    auth.canAccessInternalFAQs(caller)
  );

  const query = expandSynonyms(args.query);

  const queryTokens = [...new Set(tokenize(query))];

  if (queryTokens.length === 0) {
    notFound("No relevant FAQ was found.");
  }

  const searchable = candidates.map((faq) => ({
    faq,
    question: expandSynonyms(faq.question),
    answer: expandSynonyms(faq.answer),
  }));

  const fuse = new Fuse(searchable, {
    keys: [
      { name: "question", weight: 0.8 },
      { name: "answer", weight: 0.2 },
    ],
    includeScore: true,
    ignoreLocation: true,
    threshold: 0.3,
  });

  const fuzzyScores = new Map(
    fuse.search(query).map((result) => [
      result.item.faq.faq_id,
      1 - (result.score ?? 1),
    ])
  );

  const ranked = candidates
    .map((faq) => {
      const lexical = keywordScore(
        queryTokens,
        faq
      );

      const fuzzy =
        fuzzyScores.get(faq.faq_id) ?? 0;

      const exact =
        normalizeSearchText(faq.question) ===
        normalizeSearchText(args.query)
          ? 10
          : 0;

      return {
        faq,
        lexical,
        fuzzy,
        score: lexical + fuzzy * 2 + exact,
      };
    })
   .filter(
  (result) =>
    hasDistinctiveMatch(queryTokens, result.faq) &&
    (
      result.lexical >= 3 ||
      (
        result.lexical >= 1 &&
        result.fuzzy >= 0.7
      )
    )
)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.faq.updated_at.localeCompare(
          a.faq.updated_at
        ) ||
        a.faq.faq_id.localeCompare(b.faq.faq_id)
    );

  if (ranked.length === 0) {
    notFound("No relevant FAQ was found.");
  }

  // Return the strongest answer rather than
  // introducing weakly related policies.
  const best = ranked[0]!;

  return {
    results: [serializeFAQ(best.faq)],
  };
}
