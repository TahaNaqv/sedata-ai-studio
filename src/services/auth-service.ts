import type { Session } from "@/domain/types";
import { DEMO_ACCOUNT } from "@/mocks/catalog";
import { db, latency, ServiceError } from "@/services/mock-db";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Simulated sign-in (NFR-05). Passwords are checked only against the public demo account and
 * are never stored. Sign-up keeps just a name and email in this browser.
 */
export const authService = {
  async getSession(): Promise<Session | null> {
    return db.read((data) => data.session);
  },

  async login(email: string, password: string): Promise<Session> {
    await latency(500, 800);
    const normalized = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized)) {
      throw new ServiceError("Enter an email address like name@example.com.", "email");
    }
    if (!password) throw new ServiceError("Enter your password.", "password");

    if (normalized === DEMO_ACCOUNT.email) {
      if (password !== DEMO_ACCOUNT.password) {
        throw new ServiceError(
          "That password doesn’t match the demo account. Use the password shown below.",
          "password",
        );
      }
      return this.startSession(DEMO_ACCOUNT.name, DEMO_ACCOUNT.email);
    }
    const account = db.read((data) => data.accounts.find((item) => item.email === normalized));
    if (!account) {
      throw new ServiceError(
        "We couldn’t find an account with that email. Use the demo account or create one.",
        "email",
      );
    }
    if (password.length < 8) {
      throw new ServiceError("Passwords are at least 8 characters.", "password");
    }
    return this.startSession(account.name, account.email);
  },

  async signup(name: string, email: string, password: string): Promise<Session> {
    await latency(600, 900);
    const normalized = email.trim().toLowerCase();
    if (name.trim().length < 2) throw new ServiceError("Tell us your name.", "name");
    if (!EMAIL_PATTERN.test(normalized)) {
      throw new ServiceError("Enter an email address like name@example.com.", "email");
    }
    if (password.length < 8) {
      throw new ServiceError("Use at least 8 characters for your password.", "password");
    }
    if (normalized === DEMO_ACCOUNT.email) {
      throw new ServiceError("That’s the demo account. Log in with it instead.", "email");
    }
    db.write((data) => {
      if (!data.accounts.some((item) => item.email === normalized)) {
        data.accounts.push({ name: name.trim(), email: normalized });
      }
    });
    return this.startSession(name.trim(), normalized);
  },

  startSession(name: string, email: string): Session {
    const session: Session = { name, email, signedInAt: new Date().toISOString() };
    db.write((data) => {
      data.session = session;
    });
    return session;
  },

  async logout(): Promise<void> {
    await latency(120, 200);
    db.write((data) => {
      data.session = null;
    });
  },
};
