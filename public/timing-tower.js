export function timingTowerVisible(phase,time) {
  return phase==='race' && time>=30 && time%30<5;
}

export function createTimingTower(panel) {
  const list=panel.querySelector('ol'), rows=[];
  for(let i=0;i<10;i++){
    const row=document.createElement('li'), place=document.createElement('b');
    const name=document.createElement('span'), gap=document.createElement('small');
    place.textContent=String(i+1).padStart(2,'0');
    row.append(place,name,gap);list.append(row);rows.push({row,name,gap});
  }
  return function update(phase,time,ranked) {
    panel.hidden=!timingTowerVisible(phase,time);
    if(panel.hidden)return;
    rows.forEach(({row,name,gap},i)=>{
      const p=ranked[i];row.hidden=!p;if(!p)return;
      row.style.setProperty('--marble','hsl('+p.color+' 84% 58%)');
      name.textContent='@'+p.name;
      gap.textContent=i===0?'LİDER':Number.isFinite(p.gap)?'+'+p.gap.toFixed(2).replace('.',','):'—';
    });
  };
}
