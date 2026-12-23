import type { Player } from "../../types";
import { Box, Photo, WIDTH, fitText, positionName } from "../shared";

// 1961 Topps: a large plain photo with a white border, over two colored
// boxes holding the name and the team.

const SCHEMES = [
  { name: "#c8202f", onName: "#f9e14a", team: "#f9e14a", onTeam: "#c8202f" },
  { name: "#1f5fa8", onName: "#ffffff", team: "#f28a2e", onTeam: "#17130f" },
  { name: "#f9e14a", onName: "#17130f", team: "#2d8a4e", onTeam: "#ffffff" },
  { name: "#2d8a4e", onName: "#ffffff", team: "#f9e14a", onTeam: "#17130f" },
];

export function Topps61Front({ player }: { player: Player }) {
  const c = SCHEMES[Number(player.id) % SCHEMES.length];
  const name = player.name.toUpperCase();
  const [city, nick] = splitTeam(player.mainTeam);

  return (
    <Box width="100%" height="100%" background="#fbf8ee" padding="34px 36px" flexDirection="column">
      <Photo src={player.photoUrl} width={728} height={924} />
      <Box height={122} marginTop={6}>
        <Box width={496} marginRight={6} background={c.name} color={c.onName} flexDirection="column" alignItems="center" justifyContent="center" fontFamily="Barlow">
          <Box fontFamily="Archivo" lineHeight={1.05} fontSize={fitText(name, 464, 58, WIDTH.archivoCaps)}>{name}</Box>
          <Box fontWeight={600} fontSize={36} lineHeight={1.1}>{positionName(player.position)}</Box>
        </Box>
        <Box flex={1} background={c.team} color={c.onTeam} flexDirection="column" alignItems="center" justifyContent="center" fontFamily="Barlow" fontWeight={800} lineHeight={1.05}>
          {[city, nick].filter(Boolean).map((t) => (
            <Box key={t} fontSize={fitText(t, 206, 44, WIDTH.barlow)}>{t}</Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

function splitTeam(team: string): [string, string] {
  const at = team.search(/ (Red Sox|White Sox|Blue Jays|\S+)$/);
  return at < 0 ? ["", team || "Baseball"] : [team.slice(0, at), team.slice(at + 1)];
}
