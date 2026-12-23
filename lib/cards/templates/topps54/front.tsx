import type { Player } from "../../types";
import {
  Box, Layer, Photo, Signature, TeamLogo, WIDTH, fitText, positionName,
} from "../shared";

// 1954 Topps: a bright solid background with the name and logo on top, a big
// color portrait, a small black-and-white picture, and a signature.

const BACKGROUNDS = ["#f6d32d", "#f0812f", "#8fc7dc", "#5fae5b", "#ef5a3c", "#f3efe2"];
const INK = "#1b1512";

export function Topps54Front({ player, signature }: { player: Player; signature: boolean }) {
  const bg = BACKGROUNDS[Number(player.id) % BACKGROUNDS.length];
  const red = bg === "#ef5a3c" || bg === "#f0812f" ? "#fff6d8" : "#c8202f";
  const name = player.name.toUpperCase();
  const team = player.mainTeam.toUpperCase();
  const fade = (to: string) => `linear-gradient(${to}, ${bg}, ${bg}00)`;

  return (
    <Box width="100%" height="100%" background="#fbf8ee" padding="26px 26px 26px">
      <Box position="relative" width={748} height={1068} background={bg} overflow="hidden">
        <Layer left={118} top={196}>
          <Photo src={player.photoUrl} width={630} height={872} empty={bg} ink={INK} />
        </Layer>
        <Layer left={118} top={196} width={90} height={872} background={fade("to right")} />
        <Layer left={118} top={196} width={630} height={70} background={fade("to bottom")} />

        {player.photoUrl && (
          <Layer left={24} top={560} border={`4px solid ${INK}`} background="#fff">
            <Photo
              src={player.actionUrl ?? player.photoUrl}
              width={196}
              height={330}
              objectPosition="center"
              filter="grayscale(1) contrast(1.15)"
            />
          </Layer>
        )}

        <Layer left={28} top={26} width={520} flexDirection="column">
          <Box fontFamily="Barlow" fontWeight={800} color={red} lineHeight={1} fontSize={fitText(name, 520, 92, WIDTH.barlowCaps)}>
            {name}
          </Box>
          <Box marginTop={10} alignItems="baseline" fontFamily="Barlow" color={INK} fontSize={fitText(`${positionName(player.position)} ${team}`, 510, 42, WIDTH.barlowCaps)}>
            <Box fontWeight={600} marginRight={12} transform="skewX(-10deg)">{positionName(player.position).toLowerCase()}</Box>
            <Box fontWeight={800}>{team}</Box>
          </Box>
        </Layer>
        <Layer right={20} top={18}>
          <TeamLogo team={player.mainTeam} size={166} color={INK} />
        </Layer>

        {signature && (
          <Layer left={0} bottom={0} width={748} height={190} background="linear-gradient(to top, rgba(255,255,255,0.72), rgba(255,255,255,0))" />
        )}
        {signature && <Signature name={player.name} width={640} size={128} left={60} bottom={40} />}
      </Box>
    </Box>
  );
}
