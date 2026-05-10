interface Props {
  title: string
  icon: React.ElementType
  children: React.ReactNode
}

export function SectionCard({ title, icon: Icon, children }: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-4">
        <Icon className="w-4 h-4 text-gray-400" />
        {title}
      </h3>
      {children}
    </div>
  )
}
