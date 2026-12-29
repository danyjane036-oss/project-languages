import { BackLink, Card, LANG_COLOR, PillLink } from '../../components/ui'
import { Blob } from '../../components/Mascot'

/** Left empty on purpose: Elena will send the list of points to review. */
export default function EnGrammar() {
  return (
    <Card className="flex flex-col items-start gap-5 px-6 py-7 sm:px-9 sm:py-10">
      <BackLink to="/en">English</BackLink>
      <Blob color={LANG_COLOR.zh} size={84} />
      <h1 className="m-0 text-3xl font-extrabold sm:text-[40px]">Grammar</h1>
      <p className="m-0 max-w-[560px] leading-relaxed text-[#3E3A36]">
        Nothing here yet. When you notice a point you want to review, note it down. This corner will be built from your own list.
      </p>
      <PillLink to="/en/vocabulary">Practise phrases instead</PillLink>
    </Card>
  )
}
