import type { Player } from "../../types";
import { Box, Layer, Photo, Star, Svg, TeamLogo, WIDTH, fitText, positionName, starPoints } from "../shared";
import { LEAGUES } from "./league";

// All-Star, in the player's league color: red for American, blue for National.

export function StarLeagueFront({ player }: { player: Player }) {
  const league = LEAGUES[player.honors.allStarLeague ?? "AL"];
  const name = player.name.toUpperCase();
  const rays = Array.from({ length: 18 }, (_, i) => `<path d="M400 430 L${400 + 1200 * Math.cos((i * Math.PI) / 9)} ${430 + 1200 * Math.sin((i * Math.PI) / 9)} L${400 + 1200 * Math.cos((i * Math.PI) / 9 + 0.17)} ${430 + 1200 * Math.sin((i * Math.PI) / 9 + 0.17)}Z" fill="${league.light}" fill-opacity="0.55"/>`).join("");

  return (
    <Box width="100%" height="100%" position="relative" background={league.color}>
      <Svg width={800} height={1120} position="absolute" left={0} top={0} body={`${rays}<polygon points="${starPoints(400, 470, 560, 0.55)}" fill="${league.dark}"/>`} />
      <Layer left={100} top={128} width={600} height={690} border="10px solid #fff" borderTopLeftRadius={90} borderBottomRightRadius={90} overflow="hidden" background={league.dark}>
        <Photo src={player.photoUrl} width={580} height={670} borderTopLeftRadius={80} borderBottomRightRadius={80} />
      </Layer>
      <Layer left={0} top={30} width={800} justifyContent="center" color="#fff" fontFamily="Archivo" fontSize={46} lineHeight={1} whiteSpace="nowrap">
        {`${league.name} ALL-STAR`}
      </Layer>
      <Layer left={0} top={846} width={800} height={150} background="#fff" alignItems="center" justifyContent="center" fontFamily="Anton" color={league.color} fontSize={fitText(name, 730, 108, WIDTH.anton)} lineHeight={1}>
        {name}
      </Layer>
      <Layer left={0} top={1010} width={800} justifyContent="center" alignItems="center" color="#fff" fontFamily="Barlow" fontWeight={800} fontSize={38}>
        <Star size={36} color="#fff" marginRight={12} />
        {`${player.honors.allStar}×   ${positionName(player.position)}  •  ${player.mainTeam}`}
        <Star size={36} color="#fff" marginLeft={12} />
      </Layer>
      <Layer right={48} top={712} width={150} height={150} borderRadius={75} background="#fff" border={`8px solid ${league.color}`} alignItems="center" justifyContent="center">
        <TeamLogo team={player.mainTeam} size={104} color={league.color} />
      </Layer>
    </Box>
  );
}
