/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as asicprofit from "../asicprofit.js";
import type * as auth from "../auth.js";
import type * as backpow from "../backpow.js";
import type * as chat from "../chat.js";
import type * as claims from "../claims.js";
import type * as crons from "../crons.js";
import type * as directory from "../directory.js";
import type * as email from "../email.js";
import type * as externalSources from "../externalSources.js";
import type * as leads from "../leads.js";
import type * as market from "../market.js";
import type * as media from "../media.js";
import type * as partnerLink from "../partnerLink.js";
import type * as seller from "../seller.js";
import type * as users from "../users.js";
import type * as youtube from "../youtube.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  asicprofit: typeof asicprofit;
  auth: typeof auth;
  backpow: typeof backpow;
  chat: typeof chat;
  claims: typeof claims;
  crons: typeof crons;
  directory: typeof directory;
  email: typeof email;
  externalSources: typeof externalSources;
  leads: typeof leads;
  market: typeof market;
  media: typeof media;
  partnerLink: typeof partnerLink;
  seller: typeof seller;
  users: typeof users;
  youtube: typeof youtube;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
  authEmail: import("@convex-dev/auth/components/email/_generated/component.js").ComponentApi<"authEmail">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
};
