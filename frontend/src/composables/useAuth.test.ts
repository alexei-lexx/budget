import { describe, it, expect, vi, beforeEach } from "vitest";
import { User, UserManager } from "oidc-client-ts";
import { setUserManager, useAuth } from "./useAuth";

const mockGetUser = vi.fn();

// Only getUser and event subscriptions are used by useAuth() initialization.
// A cast is needed because a real UserManager needs OIDC settings and network access.
const mockUserManager = {
  getUser: mockGetUser,
  events: {
    addUserLoaded: vi.fn(),
    addUserUnloaded: vi.fn(),
    addUserSignedOut: vi.fn(),
  },
} as unknown as UserManager;

function createUser(authTime?: number): User {
  return new User({
    access_token: "access-token",
    token_type: "Bearer",
    profile: {
      sub: "user-id",
      iss: "https://issuer.example.com",
      aud: "client-id",
      exp: 0,
      iat: 0,
      auth_time: authTime,
    },
  });
}

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setUserManager(mockUserManager);
  });

  describe("signedInAt", () => {
    // Happy path

    it("returns sign-in time from auth_time claim", async () => {
      // Arrange
      // Stored session with auth_time claim in seconds
      mockGetUser.mockResolvedValue(createUser(1700000000));

      // Act
      const { isLoading, signedInAt } = useAuth();
      await vi.waitFor(() => expect(isLoading.value).toBe(false));

      // Assert
      expect(signedInAt.value).toEqual(new Date(1700000000 * 1000));
    });

    it("returns null when auth_time claim is missing", async () => {
      // Arrange
      // Stored session without auth_time claim
      mockGetUser.mockResolvedValue(createUser());

      // Act
      const { isLoading, signedInAt } = useAuth();
      await vi.waitFor(() => expect(isLoading.value).toBe(false));

      // Assert
      expect(signedInAt.value).toBeNull();
    });

    it("returns null when user is not signed in", async () => {
      // Arrange
      // No stored session
      mockGetUser.mockResolvedValue(null);

      // Act
      const { isLoading, signedInAt } = useAuth();
      await vi.waitFor(() => expect(isLoading.value).toBe(false));

      // Assert
      expect(signedInAt.value).toBeNull();
    });
  });
});
