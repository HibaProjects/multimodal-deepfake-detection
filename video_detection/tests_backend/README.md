# Video backend tests

```
cd ../backend && uvicorn main:app --port 8001      # in a first terminal
python test_backend.py                             # in a second terminal: 13 edge cases
python test_backend.py --real REAL_DIR --fake FAKE_DIR   # accuracy on labelled videos
```

The 15 small test files (videos, a .wav, a .txt, a corrupt file) are on the team Drive, folder
**video backend / tests_backend**: put them next to `test_backend.py`. Video files are not stored in Git.
The face in the test videos is the public-domain NASA portrait from scikit-image ("astronaut").
