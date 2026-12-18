
import {
  describe,
  it,
  expect,
  beforeEach,
} from "vitest";

import {
  DataRepository,
} from "../../src/repositories/data.repository.js";

import {
  AuthorizationService,
} from "../../src/services/authorization.service.js";

describe("Authorization service", () => {
  let repository: DataRepository;
  let auth: AuthorizationService;

  beforeEach(() => {
    repository = new DataRepository();
    auth = new AuthorizationService(repository);
  });

  it("allows teens to access their own profile", () => {
    const caller = auth.authorizeCaller({
      caller_id: "ST001",
      role: "teen",
    });

    expect(
      auth.requireStudentAccess(caller, "ST001")
        .student_id
    ).toBe("ST001");
  });

  it("denies teens access to another student", () => {
    const caller = auth.authorizeCaller({
      caller_id: "ST001",
      role: "teen",
    });

    expect(() =>
      auth.requireStudentAccess(caller, "ST002")
    ).toThrow(
      expect.objectContaining({
        code: "forbidden",
      })
    );
  });

  it("allows parents to access linked children", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P001",
      role: "parent",
    });

    expect(
      auth.canAccessStudent(caller, "ST001")
    ).toBe(true);
  });

  it("denies access to unrelated children", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P001",
      role: "parent",
    });

    expect(() =>
      auth.requireStudentAccess(caller, "ST002")
    ).toThrow(
      expect.objectContaining({
        code: "forbidden",
      })
    );
  });

  it("supports parents with multiple children", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P004",
      role: "parent",
    });

    expect(
      [...caller.authorizedStudentIds].sort()
    ).toEqual(["ST005", "ST006"]);
  });

  it.each(["P006", "P007"])(
    "allows linked parent %s to access ST008",
    (parentId) => {
      const caller = auth.authorizeCaller({
        caller_id: parentId,
        role: "parent",
      });

      expect(
        auth.canAccessStudent(caller, "ST008")
      ).toBe(true);
    }
  );

  it("allows coaches to access assigned students", () => {
    const caller = auth.authorizeCaller({
      caller_id: "C02",
      role: "coach",
    });

    expect(
      auth.canAccessStudent(caller, "ST003")
    ).toBe(true);

    expect(
      auth.canAccessStudent(caller, "ST011")
    ).toBe(true);
  });

  it("denies coaches access to unassigned students", () => {
    const caller = auth.authorizeCaller({
      caller_id: "C02",
      role: "coach",
    });

    expect(() =>
      auth.requireStudentAccess(caller, "ST001")
    ).toThrow(
      expect.objectContaining({
        code: "forbidden",
      })
    );
  });

  it("rejects unknown caller identities", () => {
    expect(() =>
      auth.authorizeCaller({
        caller_id: "P999",
        role: "parent",
      })
    ).toThrow(
      expect.objectContaining({
        code: "forbidden",
      })
    );
  });

  it("rejects role impersonation", () => {
    expect(() =>
      auth.authorizeCaller({
        caller_id: "P001",
        role: "coach",
      })
    ).toThrow(
      expect.objectContaining({
        code: "forbidden",
      })
    );
  });

  it("normalizes caller ID casing", () => {
    const caller = auth.authorizeCaller({
      caller_id: "p001",
      role: "parent",
    });

    expect(caller.caller_id).toBe("P001");
  });

  it("allows access to authorized sessions", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P001",
      role: "parent",
    });

    expect(
      auth.requireSessionAccess(caller, "S001")
        .student_id
    ).toBe("ST001");
  });

  it("denies access to another student's session", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P001",
      role: "parent",
    });

    expect(() =>
      auth.requireSessionAccess(caller, "S005")
    ).toThrow(
      expect.objectContaining({
        code: "forbidden",
      })
    );
  });

  it("handles nonexistent sessions", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P001",
      role: "parent",
    });

    expect(() =>
      auth.requireSessionAccess(caller, "S999")
    ).toThrow(
      expect.objectContaining({
        code: "not_found",
      })
    );
  });

  it("returns only authorized students", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P004",
      role: "parent",
    });

    expect(
      auth.getAuthorizedStudents(caller)
        .map((student) => student.student_id)
        .sort()
    ).toEqual(["ST005", "ST006"]);
  });

  it.each([
    ["ST001", "teen", false],
    ["P001", "parent", false],
    ["C01", "coach", true],
  ] as const)(
    "enforces internal FAQ permissions for %s",
    (callerId, role, allowed) => {
      const caller = auth.authorizeCaller({
        caller_id: callerId,
        role,
      });

      expect(
        auth.canAccessInternalFAQs(caller)
      ).toBe(allowed);
    }
  );

  it("does not disclose unrelated student existence", () => {
    const caller = auth.authorizeCaller({
      caller_id: "P001",
      role: "parent",
    });

    for (const id of ["ST002", "ST999"]) {
      expect(() =>
        auth.requireStudentAccess(caller, id)
      ).toThrow(
        expect.objectContaining({
          code: "forbidden",
        })
      );
    }
  });
});
