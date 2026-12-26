import torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(4)
m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign",device_map="cpu",dtype=torch.float32)
T="이천이십이 년 유월 첫째 주, 로또 일등은 딱 두 장이었어요. 한 장에, 백이십삼억 원. 그런데 바로 다음 주에, 이상한 일이 생겨요. 일등이... 골고루 샀다면, 열두 장쯤이 보통이래요. 그럼 왜 하필, 그 번호에 몰렸을까요?"
D=["30대 한국 남성. 낮고 편안한 목소리로 친한 친구에게 조용히 이야기를 들려주듯 말한다. 담담하고 자연스러운 일상 말투, 과장 없음.",
"A Korean man in his thirties with a low, relaxed, natural voice, quietly telling a friend an interesting story. Conversational, understated, unhurried, not acting, not announcing.",
"A Korean male documentary narrator, low warm voice, calm and curious, intimate and close to the microphone, natural conversational phrasing with subtle intonation."]
torch.manual_seed(12)
w,sr=m.generate_voice_design(text=[T]*3,instruct=D,language=["Korean"]*3,max_new_tokens=330)
for i,x in enumerate(w): sf.write(f'v/vc_{i}.wav',x,sr)
print('DONE')
