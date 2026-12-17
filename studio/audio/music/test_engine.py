import hashlib
import json
from pathlib import Path
import tempfile
import unittest
import numpy as np
from scipy.io import wavfile
from engine import CATALOG,discover_bank,render,validate_plan

class MusicTests(unittest.TestCase):
    def test_reject_invalid_inputs(self):
        for plan in [{'preset':'missing'},{'bpm':0},{'bpm':float('nan')},{'bpm':True},{'instruments':['made-up']},{'instruments':[]},{'key':'H'},{'meter':True},{'sections':[{'fromBeat':1,'toBeat':0}]}]:
            with self.subTest(plan=plan),self.assertRaises(ValueError):
                validate_plan(plan,2)
        with self.assertRaises(ValueError):validate_plan({},0)

    def test_sections_do_not_overlap(self):
        with self.assertRaises(ValueError):validate_plan({'sections':[{'fromBeat':0,'toBeat':2},{'fromBeat':1,'toBeat':3}]},2)

    def test_every_preset_sample(self):
        bank=discover_bank()
        with tempfile.TemporaryDirectory() as temp:
            output=Path(temp)
            for preset in CATALOG['presets']:
                with self.subTest(preset=preset):
                    folder=output/preset
                    manifest=render({'preset':preset},2,folder,bank)
                    rate,pcm=wavfile.read(folder/'score.wav')
                    self.assertEqual(rate,48000);self.assertEqual(pcm.shape,(96000,2))
                    self.assertGreater(float(np.sqrt(np.mean(pcm.astype(np.float64)**2))),50)
                    self.assertLessEqual(int(np.max(np.abs(pcm.astype(np.int32)))),26215)
                    self.assertGreater(manifest['noteEvents'],0)
                    self.assertEqual(manifest['plan']['meter'],3 if preset=='chamber-waltz' else 4)

    def test_repeatability_and_instrument_override(self):
        with tempfile.TemporaryDirectory() as temp:
            a=Path(temp)/'a';b=Path(temp)/'b'
            plan={'preset':'piano-minimal','instruments':['piano'],'seed':42,'bpm':100,'key':'Eb','mode':'minor'}
            first=render(plan,.75,a);second=render(plan,.75,b)
            self.assertEqual((a/'score.wav').read_bytes(),(b/'score.wav').read_bytes())
            self.assertEqual(set(first['instruments']),{'piano'})
            self.assertEqual(first['notes'],second['notes'])

if __name__=='__main__':unittest.main()
