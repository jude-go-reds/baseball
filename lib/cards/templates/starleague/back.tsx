import type { Player } from "../../types";
import { makeBack } from "../shared";
import { LEAGUES } from "./league";

function leagueBack({ name, color, dark }: (typeof LEAGUES)["AL" | "NL"]) {
  return makeBack({
    edge: color, paper: "#ffffff", ink: "#171b24",
    accent: color, onAccent: "#fff", accent2: dark,
    heading: { fontFamily: "Anton", ratio: 0.48, upper: true },
    tag: `${name} ALL-STAR`, allStarYears: true,
  });
}

const AmericanBack = leagueBack(LEAGUES.AL);
const NationalBack = leagueBack(LEAGUES.NL);

export function StarLeagueBack({ player }: { player: Player }) {
  return player.honors.allStarLeague === "NL" ? (
    <NationalBack player={player} />
  ) : (
    <AmericanBack player={player} />
  );
}
