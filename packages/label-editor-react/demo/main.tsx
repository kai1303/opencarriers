import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LabelEditor, createExampleTemplate, exampleData } from '../src/index.js';
function App(){const [template,setTemplate]=useState(createExampleTemplate);const [data,setData]=useState<unknown>(exampleData);return <LabelEditor value={template} onChange={setTemplate} sampleData={data} onSampleDataChange={setData}/>}
const root=document.getElementById('root');if(!root)throw Error('Missing root');createRoot(root).render(<App/>);
