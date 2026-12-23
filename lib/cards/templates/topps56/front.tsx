import type { Player } from "../../types";
import {
  Box, Layer, Photo, Signature, Svg, TeamLogo, WIDTH, fitText, positionName,
} from "../shared";

// 1956 Topps: sideways, with a large portrait blended into a game scene, a
// two-color name box in the corner, and a signature.

const BOXES = [
  ["#f7d02c", "#c8202f"], ["#c8202f", "#1c4f9c"], ["#1c4f9c", "#c8202f"], ["#2d8a4e", "#f0812f"],
];

// Stands in for players without a game photo.
const BALLPARK = `
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fa9d8"/><stop offset="1" stop-color="#cfe6ee"/></linearGradient></defs>
<rect width="1068" height="748" fill="url(#s)"/>
<path d="M0 250 Q534 150 1068 250 V400 H0Z" fill="#7b8790"/>
${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${272 + i * 22} Q534 ${172 + i * 22} 1068 ${272 + i * 22}" stroke="${i % 2 ? "#aab4ba" : "#5d6870"}" stroke-width="9" fill="none" stroke-dasharray="7 6"/>`).join("")}
<path d="M0 380 Q534 300 1068 380 V440 H0Z" fill="#2c5a3c"/>
<path d="M0 420 Q534 350 1068 420 V748 H0Z" fill="#5a9d4a"/>
<path d="M660 470 L1010 600 L660 748 L330 600Z" fill="#c08a55"/>
<path d="M660 505 L905 600 L660 700 L425 600Z" fill="#66a854"/>
<ellipse cx="660" cy="600" rx="44" ry="15" fill="#c08a55"/>
<g fill="#fff"><rect x="650" y="484" width="20" height="9"/><rect x="940" y="595" width="22" height="10"/><rect x="372" y="595" width="22" height="10"/></g>
<path d="M660 735 L1068 566 M660 735 L252 566" stroke="#fff" stroke-width="5"/>`;

export function Topps56Front({ player, signature }: { player: Player; signature: boolean }) {
  const [top, bottom] = BOXES[Number(player.id) % BOXES.length];
  const onTop = top === "#f7d02c" ? "#17130f" : "#fff";
  const name = player.name.toUpperCase();
  const line = `${positionName(player.position)}  •  ${player.mainTeam}`.toUpperCase();
  const mask = "linear-gradient(to right, #000 72%, transparent)";

  return (
    <Box width="100%" height="100%" background="#fbf8ee" padding={26}>
      <Box position="relative" width={1068} height={748} overflow="hidden" background="#7fa9c4">
        {player.actionUrl ? (
          // Starts partway across, so the portrait doesn't cover the player.
          <Layer left={330} top={0}>
            <Photo src={player.actionUrl} width={738} height={748} objectPosition="center" filter="saturate(1.25)" />
          </Layer>
        ) : (
          <Layer left={0} top={0}>
            <Svg width={1068} height={748} body={BALLPARK} />
          </Layer>
        )}
        <Layer left={0} top={0}>
          <Photo src={player.photoUrl} width={520} height={748} maskImage={mask} filter="saturate(1.2)" />
        </Layer>

        <Layer right={24} top={24} width={440} flexDirection="column" border="4px solid #17130f">
          <Box background={top} color={onTop} padding="8px 16px" fontFamily="Barlow" fontWeight={800} lineHeight={1.05} fontSize={fitText(name, 400, 60, WIDTH.barlowCaps)}>
            {name}
          </Box>
          <Box background={bottom} color="#fff" padding="6px 16px" fontFamily="Barlow" fontWeight={600} lineHeight={1.1} fontSize={fitText(line, 400, 32, WIDTH.barlowCaps)}>
            {line}
          </Box>
        </Layer>
        <Layer right={26} bottom={24} width={128} height={128} borderRadius={64} background="#fff" border="4px solid #17130f" alignItems="center" justifyContent="center">
          <TeamLogo team={player.mainTeam} size={94} color="#17130f" />
        </Layer>
        {signature && (
          <Layer left={0} bottom={0} width={1068} height={170} background="linear-gradient(to top, rgba(255,255,255,0.7), rgba(255,255,255,0))" />
        )}
        {signature && <Signature name={player.name} width={500} size={118} left={370} bottom={34} />}
      </Box>
    </Box>
  );
}
