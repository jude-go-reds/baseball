import type { Player } from "../../types";
import { Box, Layer, Photo, Svg, TeamLogo, WIDTH, fitText, positionName } from "../shared";

// 1989 Upper Deck: white stock with a strip of grass, chalk line and base
// down the right side, the team logo over the photo, and the name below.
// (The style is called `topps89` so existing links keep working.)

const GRASS = `
<rect width="74" height="940" fill="#2f5a35"/>
${Array.from({ length: 340 }, (_, i) => `<path d="M${(i * 47) % 74} ${(i * 89) % 940} l${(i % 5) - 2} -9" stroke="${["#4c8050", "#23472a", "#6a9a5f"][i % 3]}" stroke-width="2"/>`).join("")}
<rect x="10" y="0" width="9" height="420" fill="#f7f5ee"/>
<rect x="8" y="16" width="62" height="62" fill="#8d9290" stroke="#5a5f5d" stroke-width="3"/>`;

export function Topps89Front({ player }: { player: Player }) {
  return (
    <Box width="100%" height="100%" position="relative" background="#fdfdfb">
      <Layer left={42} top={42}>
        <Photo src={player.photoUrl} width={642} height={940} />
      </Layer>
      <Svg width={74} height={940} body={GRASS} position="absolute" left={684} top={42} />
      <Layer left={692} top={58} width={62} height={62} alignItems="center" justifyContent="center" fontFamily="Barlow" fontWeight={800} fontSize={player.position.length > 2 ? 30 : 38} color="#17130f">
        {player.position === "X" ? "" : player.position}
      </Layer>
      <Layer right={58} bottom={158} width={158} height={158} borderRadius={79} background="#fff" border="3px solid #cfcfca" alignItems="center" justifyContent="center">
        <TeamLogo team={player.mainTeam} size={118} color="#1f6f43" />
      </Layer>
      <Svg width={60} height={60} position="absolute" left={46} bottom={44} body={`<path d="M30 3 L57 30 L30 57 L3 30Z" fill="#1f7a50"/><path d="M30 15 L45 30 L30 45 L15 30Z" fill="none" stroke="#fff" stroke-width="3"/>`} />
      <Layer left={124} bottom={48} fontFamily="Barlow" fontWeight={600} fontSize={30} color="#6b6b66">{positionName(player.position)}</Layer>
      <Layer right={44} bottom={40} fontFamily="Barlow" fontWeight={600} color="#17130f" lineHeight={1} fontSize={fitText(player.name, 440, 68, WIDTH.barlow)}>
        {player.name}
      </Layer>
    </Box>
  );
}
