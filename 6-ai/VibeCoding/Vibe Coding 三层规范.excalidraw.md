---

excalidraw-plugin: parsed
tags: [excalidraw]

---
==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠==

# Excalidraw Data

## Text Elements
Vibe Coding 上下文工程三层规范 ^tTitle00

常驻层精简 · 按需层丰富 · 命中 description 才加载 ^tSub0000

第一、二层｜每次会话常驻 ^tLeftLbl

第三层｜任务匹配才加载 ^tRightLb

AGENTS.md ^tAgents0

跨工具通用 · 建议 < 100 行 ^tAgentsS

CLAUDE.md ^tClaude0

Claude 专属 · 建议 < 20 行 ^tClaudeS

SKILL.md · db-migration ^tSkill01

description 命中才读取 ^tSkill1S

SKILL.md · deploy ^tSkill02

可带 scripts/ 与 references/ ^tSkill2S

命中 description ^tArrowLb

常驻预算 ≈ 1,200 token（约 73 行）　｜　单个 skill < 500 行，只在需要时付费 ^tFooter0

%%
## Drawing
```json
{
  "type": "excalidraw",
  "version": 2,
  "source": "https://github.com/zsviczian/obsidian-excalidraw-plugin",
  "elements": [
    {"id":"rLeft000","type":"rectangle","x":60,"y":140,"width":470,"height":380,"angle":0,"strokeColor":"#1971c2","backgroundColor":"#e7f5ff","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a0","roundness":{"type":3},"seed":101,"version":1,"versionNonce":201,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false},
    {"id":"rRight00","type":"rectangle","x":670,"y":140,"width":470,"height":380,"angle":0,"strokeColor":"#087f5b","backgroundColor":"#e6fcf5","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a1","roundness":{"type":3},"seed":102,"version":1,"versionNonce":202,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false},
    {"id":"rAgents0","type":"rectangle","x":90,"y":205,"width":410,"height":110,"angle":0,"strokeColor":"#1971c2","backgroundColor":"#ffffff","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a2","roundness":{"type":3},"seed":103,"version":1,"versionNonce":203,"isDeleted":false,"boundElements":[{"id":"tAgents0","type":"text"}],"updated":1,"link":null,"locked":false},
    {"id":"tAgents0","type":"text","x":110,"y":230,"width":370,"height":30,"angle":0,"strokeColor":"#1e1e1e","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a3","roundness":null,"seed":104,"version":1,"versionNonce":204,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"AGENTS.md","originalText":"AGENTS.md","fontSize":20,"fontFamily":2,"textAlign":"center","verticalAlign":"middle","containerId":"rAgents0","autoResize":true,"lineHeight":1.25},
    {"id":"rClaude0","type":"rectangle","x":90,"y":335,"width":410,"height":110,"angle":0,"strokeColor":"#1971c2","backgroundColor":"#ffffff","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a4","roundness":{"type":3},"seed":105,"version":1,"versionNonce":205,"isDeleted":false,"boundElements":[{"id":"tClaude0","type":"text"}],"updated":1,"link":null,"locked":false},
    {"id":"tClaude0","type":"text","x":110,"y":360,"width":370,"height":30,"angle":0,"strokeColor":"#1e1e1e","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a5","roundness":null,"seed":106,"version":1,"versionNonce":206,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"CLAUDE.md","originalText":"CLAUDE.md","fontSize":20,"fontFamily":2,"textAlign":"center","verticalAlign":"middle","containerId":"rClaude0","autoResize":true,"lineHeight":1.25},
    {"id":"rSkill01","type":"rectangle","x":700,"y":205,"width":410,"height":110,"angle":0,"strokeColor":"#087f5b","backgroundColor":"#ffffff","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a6","roundness":{"type":3},"seed":107,"version":1,"versionNonce":207,"isDeleted":false,"boundElements":[{"id":"tSkill01","type":"text"}],"updated":1,"link":null,"locked":false},
    {"id":"tSkill01","type":"text","x":720,"y":230,"width":370,"height":30,"angle":0,"strokeColor":"#1e1e1e","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a7","roundness":null,"seed":108,"version":1,"versionNonce":208,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"SKILL.md · db-migration","originalText":"SKILL.md · db-migration","fontSize":20,"fontFamily":2,"textAlign":"center","verticalAlign":"middle","containerId":"rSkill01","autoResize":true,"lineHeight":1.25},
    {"id":"rSkill02","type":"rectangle","x":700,"y":335,"width":410,"height":110,"angle":0,"strokeColor":"#087f5b","backgroundColor":"#ffffff","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a8","roundness":{"type":3},"seed":109,"version":1,"versionNonce":209,"isDeleted":false,"boundElements":[{"id":"tSkill02","type":"text"}],"updated":1,"link":null,"locked":false},
    {"id":"tSkill02","type":"text","x":720,"y":360,"width":370,"height":30,"angle":0,"strokeColor":"#1e1e1e","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"a9","roundness":null,"seed":110,"version":1,"versionNonce":210,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"SKILL.md · deploy","originalText":"SKILL.md · deploy","fontSize":20,"fontFamily":2,"textAlign":"center","verticalAlign":"middle","containerId":"rSkill02","autoResize":true,"lineHeight":1.25},
    {"id":"aArrow00","type":"arrow","x":532,"y":330,"width":136,"height":0,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":2,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aA","roundness":null,"seed":111,"version":1,"versionNonce":211,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"points":[[0,0],[136,0]],"lastCommittedPoint":null,"startBinding":null,"endBinding":null,"startArrowhead":null,"endArrowhead":"arrow","elbowed":false},
    {"id":"tTitle00","type":"text","x":80,"y":40,"width":620,"height":36,"angle":0,"strokeColor":"#1e1e1e","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aB","roundness":null,"seed":112,"version":1,"versionNonce":212,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"Vibe Coding 上下文工程三层规范","originalText":"Vibe Coding 上下文工程三层规范","fontSize":28,"fontFamily":2,"textAlign":"left","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tSub0000","type":"text","x":80,"y":86,"width":700,"height":24,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aC","roundness":null,"seed":113,"version":1,"versionNonce":213,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"常驻层精简 · 按需层丰富 · 命中 description 才加载","originalText":"常驻层精简 · 按需层丰富 · 命中 description 才加载","fontSize":16,"fontFamily":2,"textAlign":"left","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tLeftLbl","type":"text","x":84,"y":158,"width":300,"height":26,"angle":0,"strokeColor":"#1971c2","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aD","roundness":null,"seed":114,"version":1,"versionNonce":214,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"第一、二层｜每次会话常驻","originalText":"第一、二层｜每次会话常驻","fontSize":18,"fontFamily":2,"textAlign":"left","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tRightLb","type":"text","x":694,"y":158,"width":300,"height":26,"angle":0,"strokeColor":"#087f5b","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aE","roundness":null,"seed":115,"version":1,"versionNonce":215,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"第三层｜任务匹配才加载","originalText":"第三层｜任务匹配才加载","fontSize":18,"fontFamily":2,"textAlign":"left","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tAgentsS","type":"text","x":110,"y":270,"width":370,"height":22,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aF","roundness":null,"seed":116,"version":1,"versionNonce":216,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"跨工具通用 · 建议 < 100 行","originalText":"跨工具通用 · 建议 < 100 行","fontSize":14,"fontFamily":2,"textAlign":"center","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tClaudeS","type":"text","x":110,"y":400,"width":370,"height":22,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aG","roundness":null,"seed":117,"version":1,"versionNonce":217,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"Claude 专属 · 建议 < 20 行","originalText":"Claude 专属 · 建议 < 20 行","fontSize":14,"fontFamily":2,"textAlign":"center","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tSkill1S","type":"text","x":720,"y":270,"width":370,"height":22,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aH","roundness":null,"seed":118,"version":1,"versionNonce":218,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"description 命中才读取","originalText":"description 命中才读取","fontSize":14,"fontFamily":2,"textAlign":"center","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tSkill2S","type":"text","x":720,"y":400,"width":370,"height":22,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aI","roundness":null,"seed":119,"version":1,"versionNonce":219,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"可带 scripts/ 与 references/","originalText":"可带 scripts/ 与 references/","fontSize":14,"fontFamily":2,"textAlign":"center","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tArrowLb","type":"text","x":536,"y":298,"width":132,"height":22,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aJ","roundness":null,"seed":120,"version":1,"versionNonce":220,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"命中 description","originalText":"命中 description","fontSize":14,"fontFamily":2,"textAlign":"center","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25},
    {"id":"tFooter0","type":"text","x":80,"y":560,"width":900,"height":24,"angle":0,"strokeColor":"#5c5c5c","backgroundColor":"transparent","fillStyle":"solid","strokeWidth":1,"strokeStyle":"solid","roughness":1,"opacity":100,"groupIds":[],"frameId":null,"index":"aK","roundness":null,"seed":121,"version":1,"versionNonce":221,"isDeleted":false,"boundElements":null,"updated":1,"link":null,"locked":false,"text":"常驻预算 ≈ 1,200 token（约 73 行）　｜　单个 skill < 500 行，只在需要时付费","originalText":"常驻预算 ≈ 1,200 token（约 73 行）　｜　单个 skill < 500 行，只在需要时付费","fontSize":16,"fontFamily":2,"textAlign":"left","verticalAlign":"top","containerId":null,"autoResize":true,"lineHeight":1.25}
  ],
  "appState": {"gridSize": 20, "viewBackgroundColor": "#ffffff"},
  "files": {}
}
```
%%
