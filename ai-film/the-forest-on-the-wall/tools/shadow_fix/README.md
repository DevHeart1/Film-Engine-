# Shadow fix for G3a take 1

G3a (the video extension of G2) lost the reindeer's shadow from the wall. These scripts lay it back in, free, from
the start of the wide (frame 5) until the lamp goes off (frame 80):

1. `prep.py WORKDIR 0.8` takes the shadow, standing at the doorway with its head lowered, from G2 at about 7.6 s
   (`g2/e_026.png`), turns it into an alpha matte and places it beside the door in G3a's frame 6 (scale 0.8,
   softened to match the girl's own shadow).
2. `anchors2.py WORKDIR` follows the camera by measuring the door opening's edge, its top and the skirting line in
   every frame (`anchors.npy`, measured first; see the session log), smooths them, and carries on with tracked
   similarity steps once the doorway leaves the frame.
3. `composite.py WORKDIR` darkens the wall to 0.6 (the darkness of the girl's own shadow) inside the matte, never
   darker than a shadow already there, and keeps the girl in front using brightness, colour and knit texture
   against the clean wall of frame 6, corrected for the take's drift in colour and exposure.

WORKDIR holds `g3a/f_NNN.png` (the take's frames, numbered from 1) and `g2/e_NNN.png` (G2 from 6.6 s).
Output: `out/G3a_t1_shadow-fixed.mp4` (frames 5 to 141 of the take: the composite to frame 80, the take as it is
after that), 5.48 s, ending on `refs/G3a_t1_f141_carrying.png`, the start frame of G3c.
