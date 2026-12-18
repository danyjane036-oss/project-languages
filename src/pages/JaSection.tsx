import { useParams } from "react-router";
import { isLevel } from "../data/ja";
import { setLevel } from "../lib/progress";
import JaStudy from "../components/JaStudy";
import { GrammarView, ReadingView } from "../components/JaGrammar";
import NotFound from "./NotFound";

export default function JaSection() {
  const { level, section } = useParams();
  if (!isLevel(level)) return <NotFound />;
  setLevel(level);
  if (section === "vocab" || section === "kanji") return <JaStudy key={`${level}-${section}`} level={level} kind={section} />;
  if (section === "grammar") return <GrammarView level={level} />;
  if (section === "reading") return <ReadingView level={level} />;
  return <NotFound />;
}
