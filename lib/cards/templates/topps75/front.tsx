import type { Player } from "../../types";
import { teamNickname } from "@/lib/teams/colors";
import { Box, Layer, Photo, Signature, Svg, WIDTH, fitText, positionName } from "../shared";

// 1975 Topps: a border split into two bright colors, the team name in big
// shadowed letters, a signature, and the position on a baseball.

const SCHEMES = [
  { top: "#7cc4e8", bottom: "#4fa845", team: "#c8202f", name: "#f9e14a" },
  { top: "#f28a2e", bottom: "#5a2a1a", team: "#5b3fa0", name: "#f9e14a" },
  { top: "#e8569a", bottom: "#6a3fa0", team: "#f9e14a", name: "#ffffff" },
  { top: "#4fa845", bottom: "#6a3fa0", team: "#f9e14a", name: "#ffffff" },
  { top: "#f9d423", bottom: "#d8322f", team: "#1f5fa8", name: "#ffffff" },
  { top: "#d8322f", bottom: "#1f5fa8", team: "#f9e14a", name: "#ffffff" },
];

const BALL = `
<circle cx="85" cy="85" r="81" fill="#fdfaf0" stroke="#17130f" stroke-width="5"/>
<path d="M24 34 Q48 85 24 136 M146 34 Q122 85 146 136" fill="none" stroke="#c8202f" stroke-width="5" stroke-dasharray="9 6"/>`;

export function Topps75Front({ player, signature }: { player: Player; signature: boolean }) {
  const c = SCHEMES[Number(player.id) % SCHEMES.length];
  const team = (player.mainTeam ? teamNickname(player.mainTeam) : "Baseball").toUpperCase();
  const name = player.name.toUpperCase();

  return (
    <Box width="100%" height="100%" position="relative" background="#fbf8ee">
      <Layer left={20} top={20} width={760} height={640} background={c.top} />
      <Layer left={20} top={660} width={760} height={440} background={c.bottom} />
      <Layer left={0} top={38} width={800} justifyContent="center" fontFamily="Archivo" lineHeight={1} color={c.team} fontSize={fitText(team, 660, 122, WIDTH.archivoCaps)} textShadow="3px 3px 0 #17130f, 6px 6px 0 #17130f, 9px 9px 0 #17130f">
        {team}
      </Layer>
      <Layer left={50} top={184} width={700} height={820} borderRadius={34} border="6px solid #fbf8ee" overflow="hidden">
        <Photo src={player.photoUrl} width={688} height={808} />
        {signature && (
          <Layer left={0} bottom={0} width={688} height={170} background="linear-gradient(to top, rgba(255,255,255,0.62), rgba(255,255,255,0))" />
        )}
      </Layer>
      {signature && <Signature name={player.name} width={450} size={112} left={84} bottom={148} />}
      <Layer left={64} bottom={36} fontFamily="Barlow" fontWeight={800} color={c.name} lineHeight={1} fontSize={fitText(name, 480, 58, WIDTH.barlowCaps)}>
        {name}
      </Layer>
      <Layer right={34} bottom={34} width={170} height={170} alignItems="center" justifyContent="center">
        <Svg width={170} height={170} body={BALL} position="absolute" left={0} top={0} />
        <Box fontFamily="Barlow" fontWeight={800} color="#17130f" fontSize={fitText(positionName(player.position), 104, 40, WIDTH.barlow)}>
          {positionName(player.position)}
        </Box>
      </Layer>
    </Box>
  );
}
