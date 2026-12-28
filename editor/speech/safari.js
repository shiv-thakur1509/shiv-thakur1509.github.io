// Safari cannot loop over a ReadableStream yet; phonemizer.js needs that to unpack its data. Import this first.
const P=self.ReadableStream&&ReadableStream.prototype;
if(P&&!P[Symbol.asyncIterator])P[Symbol.asyncIterator]=async function*(){const r=this.getReader();try{for(;;){const {done,value}=await r.read();if(done)return;yield value;}}finally{r.releaseLock();}};
