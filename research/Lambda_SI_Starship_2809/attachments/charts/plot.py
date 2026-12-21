"""Run from any directory with Python 3 and matplotlib."""
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from importlib.util import spec_from_file_location, module_from_spec
D=Path(__file__).resolve().parent
spec=spec_from_file_location('demo',D.parents[1]/'A127_A140/lambda_demo.py')
m=module_from_spec(spec)
spec.loader.exec_module(m)
navy,green,grey,orange='#132d4f','#007968','#52667a','#be5824'
def start(title,subtitle):
    fig,ax=plt.subplots(figsize=(10,5.4))
    fig.subplots_adjust(left=.16,right=.94,bottom=.2,top=.72)
    fig.text(.055,.91,title,fontsize=19,weight='bold',color=navy)
    fig.text(.055,.835,subtitle,fontsize=11,color=grey)
    ax.spines[:].set_visible(False)
    ax.tick_params(length=0,colors=navy,labelsize=11,pad=8)
    ax.set_axisbelow(True)
    return fig,ax
def save(name,note):
    fig.text(.055,.04,note,fontsize=10,color=grey)
    fig.savefig(D/(name+'.png'),dpi=150)
    plt.close(fig)
events=[m.BitEvent('Eira',t,i,1) for t,i in [(10,0),(11,1),(11,2),(11,2)]]
fig,ax=start('Tożsamość bitu zależy od zdarzenia','PRZYKŁAD   /   Źródło Eira  •  czas w ns  •  każda odebrana wartość wynosi 1')
for i,e in enumerate(events):
    ax.scatter(e.time_ns,3-i,s=760,color=green if i<3 else orange)
    ax.text(e.time_ns,3-i,'1',ha='center',va='center',color='white',weight='bold')
    ax.text(e.time_ns+.08,3-i,f'nr {e.sequence}   '+('duplikat' if i==3 else 'nowy wpis'),va='center',color=navy)
ax.set(xticks=[10,11],yticks=range(4),yticklabels=['Odbiór 4','Odbiór 3','Odbiór 2','Odbiór 1'],xlim=(9.85,11.65),ylim=(-.55,3.55))
ax.grid(axis='x',color='#d9e3ea')
save('identity','Czwarty odczyt ma ten sam klucz co trzeci. Pamięć zachowuje trzy odrębne zdarzenia.')
fig,ax=start('Kiedy rośnie pamięć?','PRZYKŁAD   /   Liczba zdarzeń po kolejnych odczytach z tego samego strumienia')
x=list(range(5))
ax.plot(x,x,'o--',color=orange,label='Odczyty',lw=2)
ax.plot(x,[len(m.snapshot(events[:i],11)) for i in x],'o-',color=green,label='Unikatowe wpisy',lw=3)
ax.set(xticks=x,yticks=x,xlabel='Numer odczytu',ylabel='Liczba zdarzeń')
ax.grid(axis='y',color='#d9e3ea')
ax.legend(frameon=False)
save('memory','Płaski odcinek oznacza duplikat. Liczba wpisów nie mierzy jakości wiedzy ani zajętych bajtów.')
import csv
with (D.parents[1]/'A127_A140/history.csv').open() as f:
    c=[int(r['files']) for r in csv.DictReader(f)]
fig,ax=start('Prognoza liczby plików w commicie','POMIAR   /   Mitek_1  •  20 prób historycznych  •  trafienie wymaga dokładnej liczby plików')
for j,rule in enumerate([m.rhythm,lambda w:w[0],lambda w:1]):
    n=sum(rule(c[i+1:i+9])==c[i] for i in range(26,6,-1))
    ax.barh(j,n,color=[green,grey,navy][j],height=.57)
    ax.text(n+.35,j,f'{n}/20  ({5*n}%)',va='center',color=navy,weight='bold')
ax.set(yticks=[0,1,2],yticklabels=['Rytm','Poprzedni','Zawsze 1'],xticks=range(0,21,5),xlim=(0,20))
ax.grid(axis='x',color='#d9e3ea')
save('results','W tej próbie stała prognoza uzyskała dwa trafienia więcej niż uproszczony rytm. Okna danych zachodzą na siebie.')
