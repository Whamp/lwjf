// Example: Barrel file imports that should be avoided

// Violation 1: lucide-react barrel import
import { Check, X, Menu, ChevronDown, ChevronUp } from 'lucide-react'
// Loads 1,583 modules!

// Violation 2: MUI barrel import  
import { Button, TextField, Select, Dialog } from '@mui/material'
// Loads 2,225 modules!

// Violation 3: lodash barrel import
import { debounce, throttle, cloneDeep, merge } from 'lodash'
// Loads 300+ modules!

// Violation 4: date-fns barrel import
import { format, parseISO, addDays, subDays } from 'date-fns'
// Loads 200+ modules!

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
      <Select label="Option" />
      <Button>Submit</Button>
    </div>
  )
}

export function UtilsDemo() {
  const debouncedFn = debounce(() => {}, 100)
  const date = format(new Date(), 'yyyy-MM-dd')
  return <div>{date}</div>
}
