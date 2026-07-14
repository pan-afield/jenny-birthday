import { isAuthorized } from "@/modules/auth/auth";
import { getJennyStatus } from "@/modules/rewards/actions";
import { BirthdayExperience } from "./birthday-experience";

export const dynamic = "force-dynamic";

export default async function Page() {
  const authorized = await isAuthorized();
  let initialClaim = null;
  let initialError: string | undefined;

  if (authorized) {
    try {
      const status = await getJennyStatus();
      initialClaim = status
        ? {
            gift: status.gift,
            podNumber: status.podNumber,
            claimedAt: status.claimedAt,
            isNewClaim: false,
          }
        : null;
    } catch {
      initialError = "ORACLE_STATUS_UNAVAILABLE";
    }
  }

  return (
    <BirthdayExperience
      initialAuthorized={authorized}
      initialClaim={initialClaim}
      initialError={initialError}
    />
  );
}
