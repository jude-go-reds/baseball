import type { Player } from "../../types";
import { Box, Layer, Photo, Svg, WIDTH, fitText, positionName, starPoints } from "../shared";

// All-Star, in the spirit of late 1950s cards: flat color, scattered stars
// and a stars-and-stripes shield behind the player.

const RED = "#d8322f";
const BLUE = "#1f5fa8";
const SHIELD = "M60 90 Q200 120 340 40 Q480 120 620 90 Q650 470 340 760 Q30 470 60 90Z";

export function StarClassicFront({ player }: { player: Player }) {
  const american = player.honors.allStarLeague !== "NL";
  const bg = american ? "#e0483a" : "#4fa3d1";
  const name = player.name.toUpperCase();
  const stars = Array.from({ length: 22 }, (_, i) => `<polygon points="${starPoints(40 + ((i * 173) % 670), 190 + ((i * 97) % 700), 26)}" fill="#f9e14a"/>`).join("");
  const shield = `${stars}<g transform="translate(30 185)"><path d="${SHIELD}" fill="#fff" stroke="#17130f" stroke-width="8"/><clipPath id="c"><path d="${SHIELD}"/></clipPath><g clip-path="url(#c)">${Array.from({ length: 7 }, (_, i) => `<rect x="${30 + i * 96}" y="250" width="48" height="520" fill="${RED}"/>`).join("")}<rect x="0" y="0" width="680" height="252" fill="${BLUE}"/></g></g>`;

  return (
    <Box width="100%" height="100%" background="#fbf8ee" padding={30}>
      <Box position="relative" width={740} height={1060} background={bg} overflow="hidden">
        <Svg width={740} height={1060} body={shield} position="absolute" left={0} top={0} />
        <Layer left={145} top={278} width={450} height={560} borderRadius={225} border="8px solid #17130f" overflow="hidden" background="#fff">
          <Photo src={player.photoUrl} width={434} height={544} borderRadius={217} />
        </Layer>
        <Layer left={0} top={24} width={740} flexDirection="column" alignItems="center">
          <Box fontFamily="Archivo" color="#f9e14a" lineHeight={1} fontSize={104} textShadow="4px 4px 0 #17130f, 7px 7px 0 #17130f">ALL-STAR</Box>
          <Box fontFamily="Barlow" fontWeight={800} color="#fff" fontSize={38} letterSpacing={4} marginTop={8}>{`${american ? "AMERICAN" : "NATIONAL"} LEAGUE`}</Box>
        </Layer>
        <Layer left={0} bottom={0} width={740} height={176} background="#17130f" flexDirection="column" alignItems="center" justifyContent="center">
          <Box fontFamily="Archivo" color="#f9e14a" lineHeight={1.1} fontSize={fitText(name, 680, 70, WIDTH.archivoCaps)}>{name}</Box>
          <Box fontFamily="Barlow" fontWeight={800} color="#fff" fontSize={36}>{`${positionName(player.position)}  •  ${player.mainTeam}  •  ${player.honors.allStar}×`}</Box>
        </Layer>
      </Box>
    </Box>
  );
}
