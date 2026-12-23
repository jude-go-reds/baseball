import type { Player } from "../../types";
import { CUTOUT_HEIGHT, CUTOUT_WIDTH } from "@/lib/photos/cutouts";
import {
  Box, Layer, Photo, Signature, Svg, WIDTH, fitText, positionName,
} from "../shared";

// 1956 Topps: sideways, with a large cut-out portrait floating over a game
// scene, and the name and team on two strips in the top corner. Players
// without a cut-out get their whole photo beside the scene instead.

const STRIPS = [
  { name: "#d3222e", onName: "#fff", team: "#f9dc2e", onTeam: "#17130f" },
  { name: "#1c4f9c", onName: "#fff", team: "#f0812f", onTeam: "#17130f" },
  { name: "#f9dc2e", onName: "#17130f", team: "#d3222e", onTeam: "#fff" },
  { name: "#23804a", onName: "#fff", team: "#f9dc2e", onTeam: "#17130f" },
];

const WIDTH_IN = 1068;
const HEIGHT = 748;
const PORTRAIT = 500; // the photo's own 2:3 shape, so nothing is cut off
const LINE = 6;
const SCENE = WIDTH_IN - PORTRAIT - LINE; // the part left of the portrait
// Game photos have the player's head near the top, so they start below the
// strips.
const SCENE_TOP = 138;
const SCENE_WIDTH = (HEIGHT - SCENE_TOP) * 3; // game photos are 3:1
const SCENE_LEFT = -Math.round((SCENE_WIDTH - SCENE) * 0.46);

// Stands in for players without a game photo.
const BALLPARK = `
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fa9d8"/><stop offset="1" stop-color="#cfe6ee"/></linearGradient></defs>
<rect width="1068" height="748" fill="url(#s)"/>
<path d="M0 250 Q534 150 1068 250 V400 H0Z" fill="#7b8790"/>
${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${272 + i * 22} Q534 ${172 + i * 22} 1068 ${272 + i * 22}" stroke="${i % 2 ? "#aab4ba" : "#5d6870"}" stroke-width="9" fill="none" stroke-dasharray="7 6"/>`).join("")}
<path d="M0 380 Q534 300 1068 380 V440 H0Z" fill="#2c5a3c"/>
<path d="M0 420 Q534 350 1068 420 V748 H0Z" fill="#5a9d4a"/>
<g transform="translate(-380 0)"><path d="M660 470 L1010 600 L660 748 L330 600Z" fill="#c08a55"/>
<path d="M660 505 L905 600 L660 700 L425 600Z" fill="#66a854"/>
<ellipse cx="660" cy="600" rx="44" ry="15" fill="#c08a55"/>
<g fill="#fff"><rect x="650" y="484" width="20" height="9"/><rect x="940" y="595" width="22" height="10"/><rect x="372" y="595" width="22" height="10"/></g>
<path d="M660 735 L1068 566 M660 735 L252 566" stroke="#fff" stroke-width="5"/></g>`;

export function Topps56Front({ player, signature }: { player: Player; signature: boolean }) {
  const c = STRIPS[Number(player.id) % STRIPS.length];
  const name = player.name.toUpperCase();
  const team = player.mainTeam.toUpperCase();
  const position = positionName(player.position).toLowerCase();
  const strip = { width: 440, padding: "0 18px", alignItems: "center", whiteSpace: "nowrap" };

  return (
    <Box width="100%" height="100%" background="#fbf8ee" padding={26}>
      <Box position="relative" width={1068} height={HEIGHT} overflow="hidden" background="#fff">
        <Box position="absolute" left={0} top={0} width={WIDTH_IN} height={HEIGHT}>
          {player.actionUrl ? (
            <Box position="relative" width={WIDTH_IN} height={HEIGHT}>
              {/* The photo's top edge, stretched up to fill the corner. */}
              <Layer left={0} top={0} width={WIDTH_IN} height={SCENE_TOP + 1} overflow="hidden">
                <Photo src={player.actionUrl} width={SCENE_WIDTH} height={24000} objectFit="fill" filter="saturate(1.25)" position="absolute" left={SCENE_LEFT} top={0} />
                <Layer left={0} top={0} width={WIDTH_IN} height={SCENE_TOP + 1} background="linear-gradient(to top, rgba(20,24,30,0), rgba(20,24,30,0.75) 70%)" />
              </Layer>
              <Photo src={player.actionUrl} width={SCENE_WIDTH} height={HEIGHT - SCENE_TOP} filter="saturate(1.25)" position="absolute" left={SCENE_LEFT} top={SCENE_TOP} />
            </Box>
          ) : (
            <Svg width={WIDTH_IN} height={HEIGHT} body={BALLPARK} />
          )}
        </Box>
        {signature && (
          <Layer left={0} bottom={0} width={WIDTH_IN} height={170} background="linear-gradient(to top, rgba(255,255,255,0.72), rgba(255,255,255,0))" />
        )}
        {player.cutout ? (
          <FloatingPlayer photo={player.photoUrl} outline={player.cutout} />
        ) : (
          <Layer right={0} top={0} borderLeft={`${LINE}px solid #fff`}>
            <Photo src={player.photoUrl} width={PORTRAIT} height={HEIGHT} filter="saturate(1.2)" />
          </Layer>
        )}

        <Layer left={20} top={20} flexDirection="column">
          <Box {...strip} height={58} background={c.name} color={c.onName} fontFamily="Archivo" fontSize={fitText(name, 378, 42, WIDTH.archivoCaps)}>
            {name}
          </Box>
          <Box {...strip} height={46} marginTop={6} background={c.team} color={c.onTeam} fontFamily="Barlow" fontSize={fitText(`${position} ${team}`, 392, 32, WIDTH.barlowCaps)}>
            <Box fontWeight={600} marginRight={10} transform="skewX(-10deg)">{position}</Box>
            <Box fontWeight={800}>{team}</Box>
          </Box>
        </Layer>
        {signature && <Signature name={player.name} width={400} size={98} left={34} bottom={34} />}
      </Box>
    </Box>
  );
}

const FLOAT = 1.12; // how much bigger than the outline's own size

/** The player lifted off the background, with a white edge and a shadow. */
function FloatingPlayer({ photo, outline }: { photo: string | null; outline: string }) {
  const width = CUTOUT_WIDTH * FLOAT;
  const height = CUTOUT_HEIGHT * FLOAT;
  const numbers = outline.match(/\d+/g)!.map(Number);
  const head = Math.min(...numbers.filter((_, i) => i % 2)) * FLOAT;
  // Leave a little room over the head without lifting the bottom edge.
  const top = Math.max(HEIGHT - height, Math.min(0, 26 - head));
  const path = outline.replace(/\d+/g, (n) => String(Math.round(Number(n) * FLOAT)));
  const back = `
<defs><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter></defs>
<g transform="translate(60 0)"><path d="${path}" transform="translate(-22 20)" fill="#000" fill-opacity="0.6" filter="url(#b)"/>
<path d="${path}" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round"/></g>`;

  return (
    <Layer right={0} top={top} width={width + 60} height={height}>
      <Svg width={width + 60} height={height} body={back} position="absolute" left={0} top={0} />
      <Photo src={photo} width={width} height={height} filter="saturate(1.2)" clipPath={`path('${path}')`} position="absolute" left={60} top={0} />
    </Layer>
  );
}
