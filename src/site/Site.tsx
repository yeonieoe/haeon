export default function Site({ onOpenApp }: { onOpenApp: () => void }) {
  return <button onClick={onOpenApp}>앱 열기</button>
}
