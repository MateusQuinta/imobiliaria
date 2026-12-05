export const READ_DEADLINE_MS=15000

export class ReadDeadlineError extends Error {
  constructor(){
    super('A consulta demorou mais que o esperado. Tente novamente.')
    this.name='ReadDeadlineError'
  }
}

// Somente leituras: expirar uma gravação pode deixar seu resultado indeterminado.
// O prazo cobre o thenable inteiro, inclusive espera pelo Auth e leitura do corpo.
export async function readWithDeadline(query,timeoutMs=READ_DEADLINE_MS){
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0)throw new TypeError('Prazo de consulta inválido.')
  const controller=new AbortController()
  let timer
  const deadline=new Promise((_,reject)=>{
    timer=setTimeout(()=>{
      reject(new ReadDeadlineError())
      controller.abort()
    },timeoutMs)
  })
  try{
    return await Promise.race([query.abortSignal(controller.signal),deadline])
  }finally{
    clearTimeout(timer)
  }
}
