import type { Player } from "../../types";
import { teamColors, teamNickname } from "@/lib/teams/colors";
import { Box, Layer, Photo, Svg, TeamLogo, WIDTH, fitText, splitName } from "../shared";

// 2025 Topps: white border, a double stripe in team colors that loops up the
// left side and off the top, the team name in script along it, and the
// position marked on a small field.

// Where each position stands on the 100x100 field icon.
const SPOTS: Record<string, [number, number]> = {
  P: [50, 62], C: [50, 88], "1B": [70, 58], "2B": [60, 45], "3B": [30, 58], SS: [40, 45],
  LF: [24, 32], CF: [50, 20], RF: [76, 32], OF: [50, 20], TWP: [50, 62], DH: [50, 82], IF: [50, 48],
};

export function Topps25Front({ player }: { player: Player }) {
  const { primary, secondary } = teamColors(player.mainTeam);
  const { first, last } = splitName(player.name);
  const nick = player.mainTeam ? teamNickname(player.mainTeam) : "Baseball";
  const [x, y] = SPOTS[player.position] ?? [50, 50];
  // Runs in from the left edge, up the side, and out through the top.
  const loop = (d: number) => `M-10 ${978 + d} H${20} Q${76 + d} ${978 + d} ${76 + d} ${900} V${150 + d} Q${76 + d} ${62 + d} ${170} ${62 + d} H${560} Q${622 + d} ${62 + d} ${622 + d} ${0} V-10`;
  const field = `<path d="M50 96 L4 42 Q50 -14 96 42Z" fill="${primary}" stroke="#fff" stroke-width="4"/><path d="M50 90 L26 62 L50 36 L74 62Z" fill="none" stroke="#fff" stroke-width="3"/><circle cx="${x}" cy="${y}" r="8" fill="${secondary}" stroke="#fff" stroke-width="2.5"/>`;

  return (
    <Box width="100%" height="100%" position="relative" background="#ffffff">
      <Layer left={92} top={78} width={668} height={984} borderTopLeftRadius={74} overflow="hidden" border={`6px solid ${secondary}`}>
        <Photo src={player.photoUrl} width={656} height={972} />
      </Layer>
      <Svg width={800} height={1120} position="absolute" left={0} top={0} body={`
        <path d="${loop(0)}" fill="none" stroke="#fff" stroke-width="66"/>
        <path d="${loop(-13)}" fill="none" stroke="${secondary}" stroke-width="24"/>
        <path d="${loop(13)}" fill="none" stroke="${primary}" stroke-width="24"/>`} />
      <Layer left={-184} top={490} width={520} height={90} alignItems="center" justifyContent="center" transform="rotate(-90deg)" fontFamily="Script" color="#fff" fontSize={fitText(nick, 480, 96, WIDTH.script)} lineHeight={1} textShadow={`3px 3px 0 ${primary}, -3px -3px 0 ${primary}, 3px -3px 0 ${primary}, -3px 3px 0 ${primary}, 0 5px 0 #17130f`}>
        {nick}
      </Layer>

      <Layer left={176} bottom={122} fontFamily="Archivo" color="#fff" lineHeight={1} transform="skewX(-10deg)" fontSize={fitText(first, 420, 46, WIDTH.archivoCaps)} textShadow="2px 2px 0 #17130f, -2px -2px 0 #17130f, 2px -2px 0 #17130f, -2px 2px 0 #17130f">
        {first.toUpperCase()}
      </Layer>
      <Layer left={120} bottom={52} width={644} height={68} background={`linear-gradient(to right, ${primary} 72%, ${secondary})`} alignItems="center" paddingLeft={62} color="#fff" fontFamily="Barlow" fontWeight={800} fontSize={fitText(last, 410, 64, WIDTH.barlowCaps)}>
        {last.toUpperCase()}
      </Layer>
      <Layer left={34} bottom={34} width={134} height={134} borderRadius={67} background="#fff" border={`5px solid ${primary}`} alignItems="center" justifyContent="center">
        <TeamLogo team={player.mainTeam} size={98} color={primary} />
      </Layer>
      <Svg width={130} height={130} position="absolute" right={30} bottom={42} body={`<g transform="scale(1.3)">${field}</g>`} />
    </Box>
  );
}
