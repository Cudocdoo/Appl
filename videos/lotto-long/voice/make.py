"""견본(ref.flac) 목소리로 script.json의 절을 문단째 읽는다. 쓰는 법: make.py 나올폴더 씨앗 [절 번호…]
2번 절은 견본의 앞부분(12.6초까지)을 그대로 쓴다. 준비: pip install qwen-tts"""
import json,sys,time,pathlib,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
here=pathlib.Path(__file__).parent; out=pathlib.Path(sys.argv[1]); out.mkdir(parents=True,exist_ok=True); seed=int(sys.argv[2])
L=json.loads((here/'script.json').read_text()); K=sys.argv[3:] or list(L)
x,sr=sf.read(here/'ref.flac'); ref=(x[:int(11.6*sr)].astype('float32'),sr)
T="이천이십이 년 유월 첫째 주, 로또 일등은 딱 두 장이었어요. 한 장에, 백이십삼억 원. 그런데 바로 다음 주에, 이상한 일이 생겨요."
torch.set_num_threads(4); m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base",device_map="cpu",dtype=torch.float32)
p=m.create_voice_clone_prompt(ref_audio=ref,ref_text=T); K.sort(key=lambda k:len(L[k]))
for i in range(0,len(K),2):
    g=K[i:i+2]; t=time.time(); torch.manual_seed(seed)
    w,r=m.generate_voice_clone(text=[L[k] for k in g],language=["Korean"]*len(g),voice_clone_prompt=p*len(g),max_new_tokens=230)
    for k,y in zip(g,w): sf.write(out/f'{k}.wav',y,r); print(k,'%.1f초'%(len(y)/r),flush=True)
    print('  걸린 %.0f초'%(time.time()-t),flush=True)
print('DONE')
