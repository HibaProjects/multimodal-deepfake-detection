# Video datasets

Dataset files are stored outside Git (access on request, no redistribution).

## FakeAVCeleb v1.2 (main dataset)
| Category | Face | Voice | Label for the video model | Videos in the dataset | Used |
|---|---|---|---|---|---|
| RealVideo-RealAudio | real | real | REAL | 500 | 500 |
| RealVideo-FakeAudio | real | fake | REAL | 500 | 200 (side test only) |
| FakeVideo-RealAudio | fake | real | FAKE | 9,709 | 250 |
| FakeVideo-FakeAudio | fake | fake | FAKE | 10,851 | 250 |

- Fake videos: at most 2 per person, spread over the people.
- **Split by person** (the `idXXXXX` folder): 500 people shuffled (seed 42) into 5 groups of 100. A person is never in training and test at the same time.
- 16 frames per video, 19,171 face crops, no video without a face.

## Celeb-DF v2 (first dataset)
200 real (Celeb-real) + 200 fake (Celeb-synthesis) videos from 50 people (4 + 4 each), split by person; 6,398 face crops.
Other Celeb-DF people and 100 YouTube-real videos were kept for extra tests.

## Why FakeAVCeleb
It is the only dataset with fake faces **and** fake voices in the same videos, so the video, audio and fusion
modules can be trained and tested on the same videos.
