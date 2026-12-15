-- TEMPLATE. This repository is public, so real riddles must never be committed.
-- Copy this file to riddles.private.sql (git-ignored), write your own, and run it in the Supabase SQL Editor.
-- Later edits: Supabase SQL Editor, e.g.  select * from hunt.riddles;   update hunt.riddles set active = false where id = 3;
--
-- egg      'coconut' takes kind text; 'train' takes text or fill; 'rickshaw' takes line
-- question what the player sees (never the answer)
-- answers  text: every accepted answer (capitals, spaces and punctuation are ignored, so use letters and digits)
--          fill: for each blank {{0}}, {{1}}... the words it accepts
--          line: the number of the broken line, counting from 0
-- solved   shown after solving: {"heading", "body"}. Optional for 'coconut'.

insert into hunt.riddles (egg, question, answers, solved) values
('coconut',
 '{"kind": "text", "body": "What is this template called?", "clue": "EXAMPLE"}',
 '["example", "an example"]',
 null),
('train',
 '{"kind": "fill", "heading": "EXAMPLE NOTE", "body": "Put the words back.", "lines": ["{{0}} then {{1}}"], "words": ["SECOND", "FIRST", "THIRD"]}',
 '[["first"], ["second"]]',
 '{"heading": "STAMPED", "body": "First, then second."}'),
('rickshaw',
 '{"kind": "line", "body": "One of these lines is wrong. Tap it.", "lines": ["1 + 1 = 2", "2 + 2 = 5"], "hint": "Count on your fingers."}',
 '1',
 '{"heading": "CASE CLOSED", "body": "Two and two make four."}');
