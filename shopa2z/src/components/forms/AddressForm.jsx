import { Button } from '@/components/common/Button'
import { ErrorNote } from '@/components/common/ui'
import { useForm } from '@/hooks/useForm'
import { newId } from '@/services/mockDb'
import { phone, pincode, required } from '@/utils/validate'
import { SelectField, TextField } from './Fields'

export const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal']

export function AddressForm({ initial, user, onSave, onCancel }) {
  const f = useForm(initial ?? { label: 'Home', name: user?.name ?? '', phone: user?.phone ?? '', line: '', city: '', state: 'Andhra Pradesh', pincode: '' }, { name: required('the full name'), phone, line: required('house number and street'), city: required('town or city'), pincode })
  return (
    <form onSubmit={f.submit((v) => onSave({ ...v, id: v.id ?? newId('ADR') }))} noValidate className="grid gap-4 sm:grid-cols-2">
      <TextField label="Full name" autoComplete="name" {...f.field('name')} /><TextField label="Mobile number" inputMode="numeric" maxLength={10} autoComplete="tel-national" {...f.field('phone')} />
      <TextField label="House number and street" className="sm:col-span-2" autoComplete="street-address" {...f.field('line')} />
      <TextField label="Town or city" {...f.field('city')} /><TextField label="PIN code" inputMode="numeric" maxLength={6} {...f.field('pincode')} />
      <SelectField label="State" options={STATES} {...f.field('state')} /><SelectField label="Save as" options={['Home', 'Work', 'Other']} {...f.field('label')} />
      <div className="sm:col-span-2"><ErrorNote>{f.formError}</ErrorNote></div>
      <div className="flex justify-end gap-3 sm:col-span-2"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button type="submit" busy={f.busy}>Save address</Button></div>
    </form>
  )
}
