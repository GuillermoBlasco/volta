# VOLTA talk radio

`speech.txt` contains the original scripts. The news, traffic, weather, match and ads are fiction. The stations do not relay live broadcasts. `speech.py` synthesizes the voices locally with Piper. It generates the crowd, whistles, impacts, station cue and ad effects from noise, pulses and oscillators. There are no sampled broadcasts, music or system voices.

Each block starts with `file-stem | title`. A speaker name starts each line of dialogue. `+` speeds up the delivery and `!` raises the pitch and level. A single word on its own cues an effect. `goal` also stretches the vowel in the commentator's goal call.

## Recording credits and terms

The game distributes only the rendered MP3s and their index. The engine, voice models and datasets are not included. The MP3s carry credits in their ID3 comments. Keep the credits with the recordings.

- **Ràdio Ciutat and Gol 90** (`ciutat-*.mp3`, `gol-*.mp3`): [CC BY-SA 3.0 Spain](https://creativecommons.org/licenses/by-sa/3.0/es/). These recordings mix newly synthesized and processed Catalan narration with original effects. [Ona](https://huggingface.co/rhasspy/piper-voices/blob/6992629d6fdfcf57cbf19cae34e747a532a390f6/ca/ca_ES/upc_ona/medium/MODEL_CARD) and [Pau](https://huggingface.co/rhasspy/piper-voices/blob/6992629d6fdfcf57cbf19cae34e747a532a390f6/ca/ca_ES/upc_pau/x_low/MODEL_CARD) use UPC-FestCat (Universitat Politècnica de Catalunya, Col·lectivaT), CC BY-SA 3.0 Spain. Pau was trained from scratch. Ona's base is [Hi-Fi TTS](https://www.openslr.org/109/), reader 92, Cori Samuel (Bakhturina, Lavrukhin, Ginsburg and Zhang, 2021), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Spanish ads** (`ad-*.mp3`): [davefx](https://huggingface.co/rhasspy/piper-voices/blob/6992629d6fdfcf57cbf19cae34e747a532a390f6/es/es_ES/davefx/medium/MODEL_CARD) uses CC0 recordings. [carlfm](https://huggingface.co/rhasspy/piper-voices/blob/6992629d6fdfcf57cbf19cae34e747a532a390f6/es/es_ES/carlfm/medium/MODEL_CARD) uses public-domain LibriVox readings by Tux. Both use the [rdh](https://github.com/r-dh/dutch-vl-tts) base trained on CC0 recordings.

Piper's [voice licensing guide](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md) distinguishes dataset licenses from model licenses. The training chains above permit commercial use. We apply the share-alike terms to the individual Catalan recordings as a precaution. Do not substitute older downloads with the same names. Some used a research-only base. The renderer checks each model and config against the pinned revision.

## Rebuild

From the repository root, with `uv`, `curl` and FFmpeg with MP3 encoding on `PATH`:

```sh
(
  set -eu
  voices=$(mktemp -d)
  trap 'rm -rf "$voices"' EXIT
  base=https://huggingface.co/rhasspy/piper-voices/resolve/6992629d6fdfcf57cbf19cae34e747a532a390f6
  for model in ca/ca_ES/upc_ona/medium/ca_ES-upc_ona-medium \
               ca/ca_ES/upc_pau/x_low/ca_ES-upc_pau-x_low \
               es/es_ES/carlfm/medium/es_ES-carlfm-medium \
               es/es_ES/davefx/medium/es_ES-davefx-medium; do
    for ext in onnx onnx.json; do
      curl -fsSL "$base/$model.$ext" -o "$voices/${model##*/}.$ext"
    done
  done
  uv run --isolated --no-project --python 3.12 --with piper-tts==1.9.2 \
    --with numpy==2.5.5 --with scipy==1.18.1 tools/drive/radio/speech.py "$voices"
)
```

This rewrites `public/data/radio/talk/` and `index.json`. Piper can vary timing between takes. Keep the index and MP3s together. No game dependency or remote speech service is needed.
