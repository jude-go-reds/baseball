import type { Player } from "../../types";
import { Box, Layer, Photo, WIDTH, fitText } from "../shared";

// Allen & Ginter: cream stock with a soft, painting-like portrait that fades
// into the paper, and engraved lettering underneath.

const CREAM = "#f6eed6";
const INK = "#3a2a1a";
const BLUE = "#5b7f95";

export function GinterFront({ player }: { player: Player }) {
  const name = player.name.toUpperCase();
  const fade = (to: string) => `linear-gradient(${to}, ${CREAM}, ${CREAM}00)`;

  return (
    <Box width="100%" height="100%" position="relative" background={CREAM}>
      <Layer left={90} top={70}>
        <Photo src={player.photoUrl} width={620} height={760} empty={CREAM} ink={INK} filter="sepia(0.35) saturate(1.15) contrast(0.95)" />
      </Layer>
      <Layer left={90} top={70} width={130} height={760} background={fade("to right")} />
      <Layer left={580} top={70} width={130} height={760} background={fade("to left")} />
      <Layer left={90} top={70} width={620} height={110} background={fade("to bottom")} />
      <Layer left={90} top={640} width={620} height={190} background={fade("to top")} />

      <Layer left={0} top={838} width={800} flexDirection="column" alignItems="center" fontFamily="OldStandard" color={INK}>
        <Box fontWeight={700} letterSpacing={2} lineHeight={1.1} fontSize={fitText(name, 640, 58, WIDTH.oldStandardCaps)}>{name}</Box>
        <Box fontSize={30} marginTop={4}>{[player.mainTeam, player.years].filter(Boolean).join("  •  ")}</Box>
        <Box fontWeight={700} fontSize={64} letterSpacing={3} color={BLUE} marginTop={6} lineHeight={1.1}>{"ALLEN & GINTER’S"}</Box>
        <Box alignItems="center" marginTop={6}>
          <Box width={120} height={3} background={INK} />
          <Box fontSize={28} letterSpacing={4} margin="0 18px">{"THE WORLD’S CHAMPIONS"}</Box>
          <Box width={120} height={3} background={INK} />
        </Box>
      </Layer>
      <Layer left={26} top={26} width={748} height={1068} border={`3px solid ${INK}`} />
      <Layer left={36} top={36} width={728} height={1048} border={`1px solid ${INK}`} />
    </Box>
  );
}
