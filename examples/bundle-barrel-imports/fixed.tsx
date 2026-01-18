// Example: Direct imports that avoid barrel file overhead

// Fixed 1: lucide-react direct imports
import Check from 'lucide-react/dist/esm/icons/check'
import X from 'lucide-react/dist/esm/icons/x'
import Menu from 'lucide-react/dist/esm/icons/menu'
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down'
import ChevronUp from 'lucide-react/dist/esm/icons/chevron-up'
// Loads only 5 modules instead of 1,583

// Fixed 2: MUI direct imports
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Select from '@mui/material/Select'
import Dialog from '@mui/material/Dialog'
// Loads only 4 components instead of 2,225

// Fixed 3: lodash direct imports
import debounce from 'lodash/debounce'
import throttle from 'lodash/throttle'
import cloneDeep from 'lodash/cloneDeep'
import merge from 'lodash/merge'
// Loads only 4 functions instead of 300+

// Fixed 4: date-fns direct imports
import format from 'date-fns/format'
import parseISO from 'date-fns/parseISO'
import addDays from 'date-fns/addDays'
import subDays from 'date-fns/subDays'
// Loads only 4 functions instead of 200+

// Usage
export function IconDemo() {
  return (
    <div>
      <Check /> <X /> <Menu />
      <ChevronDown /> <ChevronUp />
    </div>
  )
}

export function FormDemo() {
  return (
    <div>
      <TextField label="Name" />
      <Select label="Option">{/* options */}</Select>
      <Button>Submit</Button>
    </div>
  )
}

export function UtilsDemo() {
  const debouncedFn = debounce(() => {}, 100)
  const date = format(new Date(), 'yyyy-MM-dd')
  return <div>{date}</div>
}
