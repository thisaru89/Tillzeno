export const money = (cents:number) => 'Rs. ' + (cents/100).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2})
export const saleId = (id:number) => '#' + String(id).padStart(6,'0')
export const dateTime = (date:string) => new Date(date).toLocaleString('en-LK',{dateStyle:'medium',timeStyle:'short'})
export const localDay = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
export const errorMessage = (e:unknown) => e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']+': Error: /,'') : 'Something went wrong.'
