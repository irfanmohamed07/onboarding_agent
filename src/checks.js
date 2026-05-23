import {
  findIncompleteOnboarding,
  findIncompleteOnboardingOlderOrEqual,
} from "./queries.js";
import {
  filterPreviouslyNotified,
  markUsersNotified,
} from "./notification-log.js";
import { formatUserList, sendTelegramMessage } from "./telegram.js";

export const CHECK_TYPES = {
  all: { id: "all", label: "All users", daysAgo: null },
  day2: { id: "day2", label: "Day 2 new users", daysAgo: 2 },
  day3: { id: "day3", label: "Day 3 new users", daysAgo: 3 },
  day3plus: {
    id: "day3plus",
    label: "Day 3+ users",
    daysAgo: 3,
    olderOrEqual: true,
  },
};

export async function runCheck(checkId, { notify = true } = {}) {
  const check = CHECK_TYPES[checkId];
  if (!check) {
    throw new Error(
      `Unknown check: ${checkId}. Use: all, day2, day3, day3plus`
    );
  }

  const users = check.olderOrEqual
    ? await findIncompleteOnboardingOlderOrEqual(check.daysAgo)
    : await findIncompleteOnboarding(check.daysAgo);
  const usersToNotify = notify
    ? await filterPreviouslyNotified(check.id, users)
    : users;
  const message = formatUserList(usersToNotify, check.label);

  if (notify) {
    console.log(
      `Notification filter for ${check.id}: ${users.length} incomplete, ${usersToNotify.length} new, ${users.length - usersToNotify.length} already sent.`
    );
    await sendTelegramMessage(message);
    await markUsersNotified(check.id, usersToNotify);
  }

  return {
    check: check.id,
    label: check.label,
    count: usersToNotify.length,
    totalIncompleteCount: users.length,
    skippedDuplicateCount: users.length - usersToNotify.length,
    users: usersToNotify,
    message,
    notified: notify,
  };
}
