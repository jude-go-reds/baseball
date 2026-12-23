import type { Player } from "../../types";
import { Box, Layer, Photo, Star, Svg, TeamLogo, WIDTH, fitText, positionName, starPoints } from "../shared";

// All-Star, stars and stripes.

const RED = "#c8202f";
const NAVY = "#14285a";
const STRIPES = `<rect width="800" height="1120" fill="#fff"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 88}" width="44" height="1120" fill="${RED}"/>`).join("")}
<path d="M0 0 H800 V360 Q400 520 0 360Z" fill="${NAVY}"/>
${Array.from({ length: 27 }, (_, i) => `<polygon points="${starPoints(48 + (i % 9) * 88, 40 + Math.floor(i / 9) * 92, 17)}" fill="#fff"/>`).join("")}
<polygon points="${starPoints(400, 505, 470, 0.52)}" fill="#fff"/>
<polygon points="${starPoints(400, 505, 440, 0.52)}" fill="${RED}"/>`;

export function StarStripesFront({ player }: { player: Player }) {
  const name = player.name.toUpperCase();
  return (
    <Box width="100%" height="100%" position="relative" background={NAVY}>
      <Svg width={800} height={1120} body={STRIPES} position="absolute" left={0} top={0} />
      <Layer left={150} top={170} width={500} height={620} border="12px solid #fff" borderRadius={26} overflow="hidden" background={NAVY}>
        <Photo src={player.photoUrl} width={476} height={596} />
      </Layer>
      <Layer left={0} top={762} width={800} height={96} background={NAVY} borderTop="8px solid #fff" borderBottom="8px solid #fff" alignItems="center" justifyContent="center" color="#fff" fontFamily="Archivo" fontSize={50}>
        <Star size={46} color={RED} stroke="#fff" marginRight={20} />
        {`${player.honors.allStar}× ALL-STAR`}
        <Star size={46} color={RED} stroke="#fff" marginLeft={20} />
      </Layer>
      <Layer left={40} top={886} width={720} height={196} background="#fff" border={`8px solid ${NAVY}`} borderRadius={20} alignItems="center" padding="0 26px">
        <TeamLogo team={player.mainTeam} size={132} color={NAVY} />
        <Box flex={1} flexDirection="column" alignItems="center">
          <Box fontFamily="Anton" color={NAVY} lineHeight={1.15} fontSize={fitText(name, 500, 88, WIDTH.anton)}>{name}</Box>
          <Box fontFamily="Barlow" fontWeight={800} color={RED} fontSize={fitText(`${positionName(player.position)}  •  ${player.mainTeam}`, 500, 36, WIDTH.barlow)}>
            {`${positionName(player.position)}  •  ${player.mainTeam}`}
          </Box>
        </Box>
      </Layer>
    </Box>
  );
}
