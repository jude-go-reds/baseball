import type { Player } from "../../types";
import { Box, Layer, Photo, TeamLogo, WIDTH, fitText, positionName } from "../shared";

// 1958 Topps: the player on a flat, bright color with the name across the
// top, the team logo in the corner, and a position and team bar below.

const SCHEMES = [
  { bg: "#f28a2e", name: "#ffffff", bar: "#7cc0dd", onBar: "#17130f" },
  { bg: "#f6e03a", name: "#c8202f", bar: "#17130f", onBar: "#ffffff" },
  { bg: "#d8322f", name: "#f6e03a", bar: "#17130f", onBar: "#ffffff" },
  { bg: "#4fa3d1", name: "#ffffff", bar: "#c8202f", onBar: "#ffffff" },
  { bg: "#ef8fa5", name: "#17130f", bar: "#1f6b4f", onBar: "#ffffff" },
  { bg: "#6db35c", name: "#f6e03a", bar: "#17130f", onBar: "#ffffff" },
];

export function Topps58Front({ player }: { player: Player }) {
  const c = SCHEMES[Number(player.id) % SCHEMES.length];
  const team = player.mainTeam.toUpperCase();
  const fade = (to: string) => `linear-gradient(${to}, ${c.bg}, ${c.bg}00)`;

  return (
    <Box width="100%" height="100%" background="#fbf8ee" padding={30}>
      <Box position="relative" width={740} height={1060} background={c.bg} overflow="hidden">
        <Layer left={40} top={158}>
          <Photo src={player.photoUrl} width={660} height={812} empty={c.bg} ink={c.name} />
        </Layer>
        <Layer left={40} top={158} width={110} height={812} background={fade("to right")} />
        <Layer left={590} top={158} width={110} height={812} background={fade("to left")} />
        <Layer left={40} top={158} width={660} height={90} background={fade("to bottom")} />

        <Layer left={0} top={34} width={740} justifyContent="center" fontFamily="OldStandard" fontWeight={700} color={c.name} lineHeight={1} fontSize={fitText(player.name, 690, 118, WIDTH.oldStandard)}>
          {player.name}
        </Layer>
        <Layer left={0} bottom={0} width={740} height={92} background={c.bar} color={c.onBar} alignItems="center" justifyContent="space-between" padding="0 30px" fontFamily="Barlow" fontWeight={800} letterSpacing={2} fontSize={42}>
          <Box>{positionName(player.position).toUpperCase()}</Box>
          <Box fontSize={fitText(team, 380, 42, 0.55)}>{team}</Box>
        </Layer>
        <Layer right={24} bottom={70} width={170} height={170} borderRadius={85} background="#fff" border="4px solid #17130f" alignItems="center" justifyContent="center">
          <TeamLogo team={player.mainTeam} size={126} color="#17130f" />
        </Layer>
      </Box>
    </Box>
  );
}
