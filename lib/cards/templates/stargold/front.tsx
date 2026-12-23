import type { Player } from "../../types";
import { Box, Layer, Photo, Star, Svg, TeamLogo, WIDTH, fitText, positionName, starPoints } from "../shared";

// All-Star, gold foil on black.

const FOIL = "linear-gradient(135deg, #8a6420, #f7e7a6 22%, #c9982f 42%, #fff3c4 58%, #a87a24 78%, #f1d98a)";
const GOLD = "#e6c566";
// Faint gold stars scattered over the black.
const FIELD = Array.from({ length: 60 }, (_, i) => `<polygon points="${starPoints((i * 137) % 740, (i * 211) % 1060, 8 + (i % 4) * 5)}" fill="#e6c566" fill-opacity="${0.05 + (i % 5) * 0.03}"/>`).join("");

export function StarGoldFront({ player }: { player: Player }) {
  const name = player.name.toUpperCase();
  return (
    <Box width="100%" height="100%" background={FOIL} padding={26}>
      <Box position="relative" width={748} height={1068} background="#0e0d0b" borderRadius={18} overflow="hidden">
        <Svg width={748} height={1068} body={FIELD} position="absolute" left={0} top={0} />
        <Layer left={0} top={28} width={748} alignItems="center" justifyContent="center" color={GOLD} fontFamily="Barlow" fontWeight={800} fontSize={44} letterSpacing={14}>
          <Star size={38} color={GOLD} marginRight={18} />
          ALL-STAR
          <Star size={38} color={GOLD} marginLeft={4} />
        </Layer>
        <Layer left={64} top={106} width={620} height={700} background={FOIL} borderRadius={20} padding={9}>
          <Photo src={player.photoUrl} width={602} height={682} borderRadius={13} empty="#1d1b17" ink={GOLD} />
        </Layer>
        <Layer left={274} top={706} width={200} height={200} alignItems="center" justifyContent="center">
          <Star size={200} color="#0e0d0b" stroke="#0e0d0b" position="absolute" left={0} top={0} />
          <Star size={184} color={GOLD} position="absolute" left={8} top={9} />
          <Box fontFamily="Anton" fontSize={54} color="#0e0d0b" marginTop={18}>{`${player.honors.allStar}×`}</Box>
        </Layer>
        <Layer left={0} top={886} width={748} flexDirection="column" alignItems="center">
          <Box fontFamily="Anton" color={GOLD} lineHeight={1.2} fontSize={fitText(name, 660, 86, WIDTH.anton)}>{name}</Box>
          <Box fontFamily="Barlow" fontWeight={600} color="#f4ead0" fontSize={34}>{`${positionName(player.position)}  •  ${player.mainTeam}`}</Box>
        </Layer>
        <Layer right={52} top={96} width={128} height={128} borderRadius={64} background="#fff" border={`6px solid ${GOLD}`} alignItems="center" justifyContent="center">
          <TeamLogo team={player.mainTeam} size={90} color="#0e0d0b" />
        </Layer>
      </Box>
    </Box>
  );
}
