import type { Player } from "../../types";
import { teamColors } from "@/lib/teams/colors";
import { Box, Layer, Photo, Svg, TeamLogo, WIDTH, fitText } from "../shared";

// 1987 Topps: a wood-grain border, the team logo in a circle in the top
// corner, and the name in a colored box at the bottom right.

// Thin wavy vertical lines, spaced by a fixed sequence so it never changes.
const GRAIN = Array.from({ length: 95 }, (_, i) => {
  const x = i * 8.6 + ((i * 37) % 7);
  const bend = ((i * 53) % 17) - 8;
  const dark = 0.12 + ((i * 29) % 10) / 28;
  return `<path d="M${x} 0 C${x + bend} 370 ${x - bend} 740 ${x + bend / 2} 1120" fill="none" stroke="#6b3f17" stroke-opacity="${dark.toFixed(2)}" stroke-width="${1 + ((i * 13) % 4)}"/>`;
}).join("");
const WOOD = `<rect width="800" height="1120" fill="#c99a5b"/>${GRAIN}`;

export function Topps87Front({ player }: { player: Player }) {
  const { primary } = teamColors(player.mainTeam);
  const name = player.name.toUpperCase();

  return (
    <Box width="100%" height="100%" position="relative" background="#c99a5b">
      <Svg width={800} height={1120} body={WOOD} position="absolute" left={0} top={0} />
      <Layer left={44} top={44} width={712} height={976} border="5px solid #17130f" borderTopLeftRadius={150} borderBottomRightRadius={60} overflow="hidden">
        <Photo src={player.photoUrl} width={702} height={966} />
      </Layer>
      <Layer left={26} top={26} width={190} height={190} borderRadius={95} background="#fff" border="5px solid #17130f" alignItems="center" justifyContent="center">
        <TeamLogo team={player.mainTeam} size={138} color={primary} />
      </Layer>
      <Layer right={34} bottom={44} width={500} height={112} background={primary} border="5px solid #17130f" alignItems="center" justifyContent="center" color="#fff" fontFamily="Archivo" lineHeight={1} fontSize={fitText(name, 456, 62, WIDTH.archivoCaps)}>
        {name}
      </Layer>
    </Box>
  );
}
