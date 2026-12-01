import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useCreateReminder } from '../hooks/useApplications'
import { formatDateTime } from '../lib/format'
import { inputClass } from '../lib/styles'
import { Alert, Button } from './ui'

// Same limits as ReminderCreate in the backend: 1 to 100 days.
// z.coerce turns the input's text ("7") into a number before checking it.
const reminderSchema = z.object({
  days: z.coerce
    .number<string>('Enter a number of days')
    .int('Use whole days')
    .min(1, 'At least 1 day')
    .max(100, 'At most 100 days'),
})

const PRESETS = [3, 7, 14]

/** POST /applications/{id}/reminders: the backend queues a job that runs after N days. */
export function ReminderForm({ applicationId }: { applicationId: number }) {
  const reminder = useCreateReminder(applicationId)
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof reminderSchema>, unknown, z.output<typeof reminderSchema>>({
    resolver: zodResolver(reminderSchema),
    defaultValues: { days: '7' },
  })

  return (
    <form onSubmit={handleSubmit(({ days }) => reminder.mutate(days))} noValidate>
      <label htmlFor="days" className="block text-sm font-medium text-stone-700">
        Remind me to follow up in
      </label>
      <div className="mt-1.5 flex gap-2">
        <div className="relative w-28">
          <input
            id="days"
            inputMode="numeric"
            className={`${inputClass} pr-12 font-mono tabular-nums`}
            aria-invalid={errors.days ? true : undefined}
            aria-describedby={errors.days ? 'days-error' : undefined}
            {...register('days')}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-stone-400">
            days
          </span>
        </div>
        <Button type="submit" variant="secondary" disabled={reminder.isPending}>
          {reminder.isPending ? 'Scheduling…' : 'Schedule'}
        </Button>
      </div>

      <div className="mt-2 flex gap-1">
        {PRESETS.map((days) => (
          <button
            key={days}
            type="button"
            onClick={() => setValue('days', String(days), { shouldValidate: true })}
            className="rounded px-1.5 py-0.5 font-mono text-xs text-stone-500 tabular-nums transition-colors duration-150 hover:bg-stone-200/60 hover:text-stone-900"
          >
            {days}d
          </button>
        ))}
      </div>

      {errors.days && (
        <p id="days-error" role="alert" className="mt-2 text-sm text-rose-700">
          {errors.days.message}
        </p>
      )}
      {reminder.isError && (
        <div className="mt-3">
          <Alert>{reminder.error.message}</Alert>
        </div>
      )}
      {reminder.isSuccess && (
        <p role="status" className="mt-3 text-sm text-stone-600">
          Reminder set for{' '}
          <span className="font-medium text-stone-900">{formatDateTime(reminder.data.remind_at)}</span>.
        </p>
      )}
    </form>
  )
}
