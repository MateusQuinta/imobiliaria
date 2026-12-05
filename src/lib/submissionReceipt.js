// Contrato das RPCs públicas: aceite booleano e protocolo UUID opaco.
// O formato não comprova sozinho a gravação; respostas malformadas são falhas.
export function isAcceptedReceipt(value){
  return value?.accepted===true && typeof value.receipt==='string' && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value.receipt)
}
