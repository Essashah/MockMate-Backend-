-- Topic map for O Level Mathematics (4024) and Physics (5054).
--
-- STATUS: DRAFT. The topic and point wording is our own, based on the public structure of
-- the two syllabuses (not copied from Cambridge text). A subject teacher must verify
-- coverage before this is treated as final.
--
-- 4024 follows the 2025-2027 syllabus: nine topics. Paper 1 and Paper 2 share that
-- content. Point 1.14, calculator use, is left out until Paper 2 is added.
-- Matrices and loci are not in the current syllabus and are removed on re-seed.
--
-- 5054 follows the 2026-2028 syllabus: six topics. The old 21-topic map is removed
-- on re-seed. Space physics and momentum are included.
--
-- Safe to re-run: every insert upserts on the natural key, so edits here update existing
-- rows and keep their ids. Topics and points that are no longer listed are deleted.
-- Apply with: npm run db:seed

begin;

insert into public.subjects (code, name)
values
  ('4024', 'Mathematics'),
  ('5054', 'Physics')
on conflict (code) do update set name = excluded.name;

-- ---------------------------------------------------------------------------
-- Topics
-- ---------------------------------------------------------------------------
insert into public.topics (subject_id, code, name, sort_order)
select s.id, v.code, v.name, v.sort_order
from (values
  ('4024', '1', 'Number',                      1),
  ('4024', '2', 'Algebra and graphs',          2),
  ('4024', '3', 'Coordinate geometry',         3),
  ('4024', '4', 'Geometry',                    4),
  ('4024', '5', 'Mensuration',                 5),
  ('4024', '6', 'Trigonometry',                6),
  ('4024', '7', 'Transformations and vectors', 7),
  ('4024', '8', 'Probability',                 8),
  ('4024', '9', 'Statistics',                  9),

  ('5054', '1', 'Motion, forces and energy',     1),
  ('5054', '2', 'Thermal physics',               2),
  ('5054', '3', 'Waves',                         3),
  ('5054', '4', 'Electricity and magnetism',     4),
  ('5054', '5', 'Nuclear physics',               5),
  ('5054', '6', 'Space physics',                 6)
) as v (subject_code, code, name, sort_order)
join public.subjects s on s.code = v.subject_code
on conflict (subject_id, code) do update
  set name = excluded.name, sort_order = excluded.sort_order;

-- ---------------------------------------------------------------------------
-- Syllabus points
-- ---------------------------------------------------------------------------
insert into public.syllabus_points (topic_id, code, statement, sort_order)
select t.id, v.code, v.statement, v.sort_order
from (values
  -- Mathematics 4024, Paper 1 scope. Calculator use (1.14) is omitted until Paper 2.
  ('4024', '1', '1.1', 'Identify types of number, including primes, factors, multiples, HCF, LCM and reciprocals', 1),
  ('4024', '1', '1.2', 'Use set language, notation and Venn diagrams for up to three sets', 2),
  ('4024', '1', '1.3', 'Calculate with squares, cubes, roots and other powers of numbers', 3),
  ('4024', '1', '1.4', 'Convert between fractions, decimals, recurring decimals and percentages', 4),
  ('4024', '1', '1.5', 'Order quantities and use the symbols for equal, not equal and inequalities', 5),
  ('4024', '1', '1.6', 'Use the four operations with integers, fractions and decimals, including brackets', 6),
  ('4024', '1', '1.7', 'Use positive, zero, negative and fractional indices and the rules of indices', 7),
  ('4024', '1', '1.8', 'Write numbers in standard form and calculate with them', 8),
  ('4024', '1', '1.9', 'Round values and estimate calculations to a suitable degree of accuracy', 9),
  ('4024', '1', '1.10', 'Find upper and lower bounds for rounded measurements and calculations', 10),
  ('4024', '1', '1.11', 'Simplify ratios, share a quantity in a given ratio and use proportion', 11),
  ('4024', '1', '1.12', 'Solve problems involving rates, including average speed', 12),
  ('4024', '1', '1.13', 'Calculate percentages, percentage change, reverse percentages and interest', 13),
  ('4024', '1', '1.15', 'Calculate with time units and read clocks and timetables', 14),
  ('4024', '1', '1.16', 'Calculate with money and convert between currencies', 15),
  ('4024', '1', '1.17', 'Solve problems involving exponential growth and decay', 16),
  ('4024', '1', '1.18', 'Simplify surds and rationalise a denominator', 17),

  ('4024', '2', '2.1', 'Use letters for unknown numbers and substitute values into expressions', 1),
  ('4024', '2', '2.2', 'Expand, simplify and factorise algebraic expressions, including completing the square', 2),
  ('4024', '2', '2.3', 'Simplify algebraic fractions and rational expressions', 3),
  ('4024', '2', '2.4', 'Use the rules of indices with algebraic terms', 4),
  ('4024', '2', '2.5', 'Solve linear, simultaneous, quadratic and fractional equations, and change the subject of a formula', 5),
  ('4024', '2', '2.6', 'Solve linear inequalities and show them on a number line or graph', 6),
  ('4024', '2', '2.7', 'Continue sequences and find the nth term', 7),
  ('4024', '2', '2.8', 'Write direct and inverse proportion algebraically and find unknown values', 8),
  ('4024', '2', '2.9', 'Interpret practical graphs, including distance-time and speed-time graphs', 9),
  ('4024', '2', '2.10', 'Draw and interpret graphs of functions and solve equations graphically', 10),
  ('4024', '2', '2.11', 'Recognise and sketch linear, quadratic, cubic, reciprocal and exponential graphs', 11),
  ('4024', '2', '2.12', 'Use function notation, domain, range, inverse functions and composite functions', 12),

  ('4024', '3', '3.1', 'Use and interpret coordinates in two dimensions', 1),
  ('4024', '3', '3.2', 'Draw straight-line graphs from linear equations', 2),
  ('4024', '3', '3.3', 'Find the gradient of a straight line from a graph or from two points', 3),
  ('4024', '3', '3.4', 'Find the length and midpoint of a line segment', 4),
  ('4024', '3', '3.5', 'Find and interpret the equation of a straight line', 5),
  ('4024', '3', '3.6', 'Find the gradient and equation of a line parallel to a given line', 6),
  ('4024', '3', '3.7', 'Find the gradient and equation of a line perpendicular to a given line', 7),

  ('4024', '4', '4.1', 'Use the vocabulary of lines, angles, polygons, circles and solids', 1),
  ('4024', '4', '4.2', 'Measure and draw lines and angles, construct a triangle from three sides, and use nets', 2),
  ('4024', '4', '4.3', 'Draw and interpret scale drawings and three-figure bearings', 3),
  ('4024', '4', '4.4', 'Use similarity to find lengths, areas and volumes', 4),
  ('4024', '4', '4.5', 'Recognise line symmetry and rotational symmetry in plane shapes and solids', 5),
  ('4024', '4', '4.6', 'Calculate angles using line, triangle, polygon and parallel-line facts', 6),
  ('4024', '4', '4.7', 'Use circle angle theorems, including the alternate segment theorem', 7),
  ('4024', '4', '4.8', 'Use symmetry properties of chords and tangents in a circle', 8),

  ('4024', '5', '5.1', 'Convert between metric units of length, area, volume, capacity and mass', 1),
  ('4024', '5', '5.2', 'Find the perimeter and area of rectangles, triangles, parallelograms and trapezia', 2),
  ('4024', '5', '5.3', 'Find the circumference and area of a circle, and the length and area of arcs and sectors', 3),
  ('4024', '5', '5.4', 'Find the surface area and volume of common solids', 4),
  ('4024', '5', '5.5', 'Solve problems with compound shapes and parts of shapes or solids', 5),

  ('4024', '6', '6.1', 'Use Pythagoras theorem in right-angled triangles', 1),
  ('4024', '6', '6.2', 'Use sine, cosine and tangent in right-angled triangles, including elevation and depression', 2),
  ('4024', '6', '6.3', 'Use the sine rule, cosine rule and the area formula for any triangle', 3),
  ('4024', '6', '6.4', 'Solve three-dimensional problems with Pythagoras and trigonometry', 4),

  ('4024', '7', '7.1', 'Describe and draw reflections, rotations, enlargements and translations', 1),
  ('4024', '7', '7.2', 'Write vectors in column form, and add, subtract and scale them', 2),
  ('4024', '7', '7.3', 'Calculate the magnitude of a column vector', 3),
  ('4024', '7', '7.4', 'Use position vectors and vector geometry to solve problems', 4),

  ('4024', '8', '8.1', 'Use the probability scale and find the probability of a single event', 1),
  ('4024', '8', '8.2', 'Use relative frequency as an estimate of probability and find expected frequency', 2),
  ('4024', '8', '8.3', 'Find probabilities of combined events with diagrams, tables and tree diagrams', 3),

  ('4024', '9', '9.1', 'Classify and tabulate statistical data', 1),
  ('4024', '9', '9.2', 'Read and compare data from tables and statistical diagrams', 2),
  ('4024', '9', '9.3', 'Calculate averages and measures of spread, including from grouped data', 3),
  ('4024', '9', '9.4', 'Draw and interpret bar charts, pie charts, pictograms and frequency tables', 4),
  ('4024', '9', '9.5', 'Draw and interpret scatter diagrams and a line of best fit', 5),
  ('4024', '9', '9.6', 'Use cumulative frequency diagrams to estimate the median, quartiles and interquartile range', 6),
  ('4024', '9', '9.7', 'Draw and interpret histograms and calculate with frequency density', 7),

  -- Physics 5054, 2026-2028 syllabus. Point wording is our own.
  ('5054', '1', '1.1', 'Measure length, volume and time, and distinguish scalars from vectors', 1),
  ('5054', '1', '1.2', 'Define speed, velocity and acceleration, and interpret motion graphs', 2),
  ('5054', '1', '1.3', 'Distinguish mass from weight and use gravitational field strength', 3),
  ('5054', '1', '1.4', 'Define density and determine it for liquids and solids', 4),
  ('5054', '1', '1.5', 'Use forces, friction, springs, circular motion, moments and centre of gravity', 5),
  ('5054', '1', '1.6', 'Use momentum, impulse and conservation of momentum', 6),
  ('5054', '1', '1.7', 'Use energy stores, work, power, efficiency and energy resources', 7),
  ('5054', '1', '1.8', 'Calculate pressure in solids and liquids', 8),

  ('5054', '2', '2.1', 'Describe states of matter and the kinetic particle model', 1),
  ('5054', '2', '2.2', 'Use thermal expansion, specific heat capacity, latent heat and evaporation', 2),
  ('5054', '2', '2.3', 'Describe conduction, convection and radiation', 3),

  ('5054', '3', '3.1', 'Describe wave properties and use the wave equation', 1),
  ('5054', '3', '3.2', 'Use reflection, refraction, lenses and dispersion of light', 2),
  ('5054', '3', '3.3', 'Describe the electromagnetic spectrum, its uses and its dangers', 3),
  ('5054', '3', '3.4', 'Describe sound waves, echoes, speed of sound and ultrasound', 4),

  ('5054', '4', '4.1', 'Describe magnets, magnetic materials and magnetic fields', 1),
  ('5054', '4', '4.2', 'Use charge, current, e.m.f., potential difference and resistance', 2),
  ('5054', '4', '4.3', 'Draw circuits and calculate series, parallel and potential divider values', 3),
  ('5054', '4', '4.4', 'Calculate electrical power and energy cost, and describe mains safety', 4),
  ('5054', '4', '4.5', 'Describe electromagnetic induction, generators, motors and transformers', 5),
  ('5054', '4', '4.6', 'Use an oscilloscope to display waveforms and measure p.d. and time', 6),

  ('5054', '5', '5.1', 'Describe atomic structure, ions, isotopes and nuclide notation', 1),
  ('5054', '5', '5.2', 'Describe radioactivity, decay, fission, fusion, half-life and safety', 2),

  ('5054', '6', '6.1', 'Describe the Earth, the Solar System, orbits and gravitational fields', 1),
  ('5054', '6', '6.2', 'Describe stars, galaxies, stellar life cycles, redshift and the Big Bang', 2)
) as v (subject_code, topic_code, code, statement, sort_order)
join public.subjects s on s.code = v.subject_code
join public.topics t on t.subject_id = s.id and t.code = v.topic_code
on conflict (topic_id, code) do update
  set statement = excluded.statement, sort_order = excluded.sort_order;

-- Drop 4024 points and topics that the current syllabus no longer uses.
delete from public.syllabus_points sp
using public.topics t, public.subjects s
where sp.topic_id = t.id
  and t.subject_id = s.id
  and s.code = '4024'
  and (t.code, sp.code) not in (
    select v.topic_code, v.point_code
    from (values
      ('1', '1.1'), ('1', '1.2'), ('1', '1.3'), ('1', '1.4'), ('1', '1.5'),
      ('1', '1.6'), ('1', '1.7'), ('1', '1.8'), ('1', '1.9'), ('1', '1.10'),
      ('1', '1.11'), ('1', '1.12'), ('1', '1.13'), ('1', '1.15'), ('1', '1.16'),
      ('1', '1.17'), ('1', '1.18'),
      ('2', '2.1'), ('2', '2.2'), ('2', '2.3'), ('2', '2.4'), ('2', '2.5'),
      ('2', '2.6'), ('2', '2.7'), ('2', '2.8'), ('2', '2.9'), ('2', '2.10'),
      ('2', '2.11'), ('2', '2.12'),
      ('3', '3.1'), ('3', '3.2'), ('3', '3.3'), ('3', '3.4'), ('3', '3.5'),
      ('3', '3.6'), ('3', '3.7'),
      ('4', '4.1'), ('4', '4.2'), ('4', '4.3'), ('4', '4.4'), ('4', '4.5'),
      ('4', '4.6'), ('4', '4.7'), ('4', '4.8'),
      ('5', '5.1'), ('5', '5.2'), ('5', '5.3'), ('5', '5.4'), ('5', '5.5'),
      ('6', '6.1'), ('6', '6.2'), ('6', '6.3'), ('6', '6.4'),
      ('7', '7.1'), ('7', '7.2'), ('7', '7.3'), ('7', '7.4'),
      ('8', '8.1'), ('8', '8.2'), ('8', '8.3'),
      ('9', '9.1'), ('9', '9.2'), ('9', '9.3'), ('9', '9.4'), ('9', '9.5'),
      ('9', '9.6'), ('9', '9.7')
    ) as v (topic_code, point_code)
  );

delete from public.topics t
using public.subjects s
where t.subject_id = s.id
  and s.code = '4024'
  and t.code not in ('1', '2', '3', '4', '5', '6', '7', '8', '9');

-- Drop 5054 points and topics that the current syllabus no longer uses.
delete from public.syllabus_points sp
using public.topics t, public.subjects s
where sp.topic_id = t.id
  and t.subject_id = s.id
  and s.code = '5054'
  and (t.code, sp.code) not in (
    select v.topic_code, v.point_code
    from (values
      ('1', '1.1'), ('1', '1.2'), ('1', '1.3'), ('1', '1.4'),
      ('1', '1.5'), ('1', '1.6'), ('1', '1.7'), ('1', '1.8'),
      ('2', '2.1'), ('2', '2.2'), ('2', '2.3'),
      ('3', '3.1'), ('3', '3.2'), ('3', '3.3'), ('3', '3.4'),
      ('4', '4.1'), ('4', '4.2'), ('4', '4.3'), ('4', '4.4'),
      ('4', '4.5'), ('4', '4.6'),
      ('5', '5.1'), ('5', '5.2'),
      ('6', '6.1'), ('6', '6.2')
    ) as v (topic_code, point_code)
  );

delete from public.topics t
using public.subjects s
where t.subject_id = s.id
  and s.code = '5054'
  and t.code not in ('1', '2', '3', '4', '5', '6');

commit;
