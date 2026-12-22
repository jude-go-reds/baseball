import { ShareLinkButton } from "@/app/ShareLinkButton";

type Props = {
  ownerId: string;
  teamId: string;
  lineupName?: string;
};

export function ShareButton({ ownerId, teamId, lineupName }: Props) {
  return (
    <ShareLinkButton
      path={`/lineup/${ownerId}/${teamId}`}
      title={lineupName ? `${lineupName} — Stat Cards` : "Stat Cards lineup"}
    />
  );
}
