type StatusType = 'red' | 'yellow' | 'green' | 'partial'

interface StatusBadgeProps {
  status: StatusType
  label: string
}

export default function StatusBadge({ status, label }: StatusBadgeProps) {
  const styles = {
    red: 'bg-red-100 text-red-700',
    yellow: 'bg-yellow-100 text-yellow-700',
    green: 'bg-green-100 text-green-700',
    partial: 'bg-blue-100 text-blue-700',
  }

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${styles[status]}`}>
      {label}
    </span>
  )
}
