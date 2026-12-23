import type { Player } from "../../types";
import { teamColors } from "@/lib/teams/colors";
import { Box, Layer, Photo, TeamLogo, WIDTH, fitText, positionName } from "../shared";

// 2000 Topps: a silver-gray border around a full photo, with striped team
// color bars and gold lettering along the bottom.

const GOLD = "#e3c878";

export function Topps00Front({ player }: { player: Player }) {
  const { primary, secondary } = teamColors(player.mainTeam);
  const name = player.name.toUpperCase();
  const team = player.mainTeam.toUpperCase();

  return (
    <Box width="100%" height="100%" background="linear-gradient(135deg, #a9a59c, #8b877d 45%, #b3afa6)" padding={36}>
      <Box position="relative" width={728} height={1048} overflow="hidden">
        <Photo src={player.photoUrl} width={728} height={1048} />
        <Layer left={26} bottom={212} width={150} height={150} borderRadius={75} background="rgba(255,255,255,0.88)" alignItems="center" justifyContent="center">
          <TeamLogo team={player.mainTeam} size={116} color={primary} />
        </Layer>
        <Layer left={0} bottom={164} width={300} height={28} background={secondary} />
        <Layer left={0} bottom={122} width={728} height={42} background="#24211e" alignItems="center" padding="0 26px" justifyContent="space-between" color={GOLD} fontFamily="Barlow" fontWeight={600} letterSpacing={3} fontSize={28}>
          <Box fontSize={fitText(team, 420, 28, 0.62)}>{team}</Box>
          <Box>{positionName(player.position).toUpperCase()}</Box>
        </Layer>
        <Layer left={0} bottom={94} width={728} height={28} background={primary} />
        <Layer left={0} bottom={0} width={728} height={94} background="#24211e" alignItems="center">
          <Box width={118} height={94} background={primary} alignItems="center" justifyContent="center">
            {[0, 1, 2].map((i) => (
              <Box key={i} width={12} height={12} margin="0 6px" background={GOLD} transform="rotate(45deg)" />
            ))}
          </Box>
          <Box flex={1} justifyContent="center" color={GOLD} fontFamily="Archivo" fontSize={fitText(name, 570, 58, WIDTH.archivoCaps)}>{name}</Box>
        </Layer>
      </Box>
    </Box>
  );
}
