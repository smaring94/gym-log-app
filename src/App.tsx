import { ActiveWorkout } from './screens/ActiveWorkout'
import { Calendar } from './screens/Calendar'
import { History, SessionDetail } from './screens/History'
import { Home } from './screens/Home'
import { MuscleBalance } from './screens/MuscleBalance'
import { ExerciseProgress, Progress } from './screens/Progress'
import { RoutineDetail } from './screens/RoutineDetail'
import { RoutineEdit } from './screens/RoutineEdit'
import { Settings } from './screens/Settings'
import { useRoute } from './ui/router'
import { TabBar } from './ui/TabBar'
import { useData } from './ui/useData'

export function App() {
  const [page = '', id] = useRoute()
  const data = useData()
  if (!data) return <p className="p-6 text-zinc-400">Loading…</p>

  if (page === 'workout') return <ActiveWorkout data={data} />
  if (page === 'muscles') return <MuscleBalance data={data} />
  if (page === 'progress' && id) return <ExerciseProgress data={data} id={id} />
  if (page === 'routine' && id) return <RoutineDetail data={data} id={id} />
  if (page === 'edit' && id) return <RoutineEdit data={data} id={id} />
  if (page === 'history' && id) return <SessionDetail key={id} data={data} id={id} />
  return (
    <>
      {page === 'calendar' ? (
        <Calendar data={data} />
      ) : page === 'progress' ? (
        <Progress data={data} />
      ) : page === 'history' ? (
        <History data={data} />
      ) : page === 'settings' ? (
        <Settings />
      ) : (
        <Home data={data} />
      )}
      <TabBar current={page} />
    </>
  )
}
