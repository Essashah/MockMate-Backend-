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
-- Safe to re-run: every insert upserts on the natural key, so edits here update existing
-- rows and keep their ids. 4024 topics and points that are no longer listed are deleted.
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

  ('5054', '1',  'Physical quantities and measurement', 1),
  ('5054', '2',  'Motion',                              2),
  ('5054', '3',  'Mass, weight and density',            3),
  ('5054', '4',  'Forces',                              4),
  ('5054', '5',  'Energy, work and power',              5),
  ('5054', '6',  'Pressure',                            6),
  ('5054', '7',  'Kinetic particle model of matter',    7),
  ('5054', '8',  'Thermal properties and temperature',  8),
  ('5054', '9',  'Transfer of thermal energy',          9),
  ('5054', '10', 'General wave properties',            10),
  ('5054', '11', 'Light',                              11),
  ('5054', '12', 'Electromagnetic spectrum',           12),
  ('5054', '13', 'Sound',                              13),
  ('5054', '14', 'Static electricity',                 14),
  ('5054', '15', 'Current electricity',                15),
  ('5054', '16', 'D.C. circuits',                      16),
  ('5054', '17', 'Practical electricity',              17),
  ('5054', '18', 'Magnetism and electromagnetism',     18),
  ('5054', '19', 'Electromagnetic induction',          19),
  ('5054', '20', 'The nuclear atom',                   20),
  ('5054', '21', 'Radioactivity',                      21)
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

  -- Physics 5054
  ('5054', '1', '1.1', 'Measure length, volume and time with suitable instruments and read scales accurately', 1),
  ('5054', '1', '1.2', 'Distinguish scalar quantities from vector quantities', 2),
  ('5054', '1', '1.3', 'Use SI units, prefixes and standard form', 3),
  ('5054', '1', '1.4', 'Improve reliability by repeating readings and finding averages', 4),

  ('5054', '2', '2.1', 'Define and calculate speed, velocity and acceleration', 1),
  ('5054', '2', '2.2', 'Interpret distance-time and speed-time graphs', 2),
  ('5054', '2', '2.3', 'Use the gradient and area of a speed-time graph to find acceleration and distance', 3),
  ('5054', '2', '2.4', 'Describe free fall, air resistance and terminal velocity', 4),

  ('5054', '3', '3.1', 'Distinguish mass from weight and use weight = mass x gravitational field strength', 1),
  ('5054', '3', '3.2', 'Calculate density and measure it for regular and irregular solids and for liquids', 2),
  ('5054', '3', '3.3', 'Explain floating and sinking in terms of density', 3),

  ('5054', '4', '4.1', 'Describe how forces change the shape, size, speed or direction of an object', 1),
  ('5054', '4', '4.2', 'Find the resultant of forces along a line and use force = mass x acceleration', 2),
  ('5054', '4', '4.3', 'Describe the extension of springs and the limit of proportionality', 3),
  ('5054', '4', '4.4', 'Describe friction and the force needed for circular motion', 4),
  ('5054', '4', '4.5', 'Calculate moments and apply the principle of moments to objects in equilibrium', 5),
  ('5054', '4', '4.6', 'Describe centre of gravity and its effect on stability', 6),

  ('5054', '5', '5.1', 'Name energy stores and transfers and state the conservation of energy', 1),
  ('5054', '5', '5.2', 'Calculate gravitational potential energy and kinetic energy', 2),
  ('5054', '5', '5.3', 'Calculate work done and power', 3),
  ('5054', '5', '5.4', 'Compare energy resources and calculate the efficiency of a device', 4),

  ('5054', '6', '6.1', 'Calculate pressure from force and area', 1),
  ('5054', '6', '6.2', 'Calculate the pressure in a liquid from its depth and density', 2),
  ('5054', '6', '6.3', 'Describe atmospheric pressure and how barometers and manometers measure pressure', 3),

  ('5054', '7', '7.1', 'Describe the arrangement and motion of particles in solids, liquids and gases', 1),
  ('5054', '7', '7.2', 'Explain gas pressure using particle collisions and relate it to temperature and volume', 2),
  ('5054', '7', '7.3', 'Explain Brownian motion as evidence for moving particles', 3),

  ('5054', '8', '8.1', 'Describe thermal expansion and its uses and consequences', 1),
  ('5054', '8', '8.2', 'Use specific heat capacity and specific latent heat in calculations', 2),
  ('5054', '8', '8.3', 'Describe how thermometers and temperature scales are defined', 3),
  ('5054', '8', '8.4', 'Distinguish evaporation from boiling', 4),

  ('5054', '9', '9.1', 'Describe conduction, convection and radiation with examples', 1),
  ('5054', '9', '9.2', 'Explain how surface colour and texture affect radiation', 2),
  ('5054', '9', '9.3', 'Explain how insulation and the vacuum flask reduce heat transfer', 3),

  ('5054', '10', '10.1', 'Describe transverse and longitudinal waves with examples', 1),
  ('5054', '10', '10.2', 'Define amplitude, wavelength, frequency, period and wavefront', 2),
  ('5054', '10', '10.3', 'Use the wave equation: speed = frequency x wavelength', 3),
  ('5054', '10', '10.4', 'Describe reflection, refraction and diffraction of waves, for example in a ripple tank', 4),

  ('5054', '11', '11.1', 'Apply the law of reflection and describe images formed by plane mirrors', 1),
  ('5054', '11', '11.2', 'Describe refraction and use refractive index and the critical angle', 2),
  ('5054', '11', '11.3', 'Describe total internal reflection and its uses, such as optical fibres', 3),
  ('5054', '11', '11.4', 'Draw ray diagrams for thin lenses and describe uses such as the magnifying glass', 4),

  ('5054', '12', '12.1', 'List the regions of the electromagnetic spectrum in order of wavelength and frequency', 1),
  ('5054', '12', '12.2', 'State the properties all electromagnetic waves share', 2),
  ('5054', '12', '12.3', 'Describe the uses and dangers of each region', 3),

  ('5054', '13', '13.1', 'Describe how sound is produced and why it needs a medium to travel', 1),
  ('5054', '13', '13.2', 'Relate pitch to frequency and loudness to amplitude', 2),
  ('5054', '13', '13.3', 'Measure the speed of sound and compare it in solids, liquids and gases', 3),
  ('5054', '13', '13.4', 'Describe ultrasound and its uses', 4),

  ('5054', '14', '14.1', 'Describe charging by friction and the forces between charges', 1),
  ('5054', '14', '14.2', 'Explain charging by induction and the difference between conductors and insulators', 2),
  ('5054', '14', '14.3', 'Describe electric fields and the uses and dangers of static electricity', 3),

  ('5054', '15', '15.1', 'Define current, charge, potential difference, e.m.f. and resistance', 1),
  ('5054', '15', '15.2', 'Use V = IR and Q = It', 2),
  ('5054', '15', '15.3', 'Describe how resistance depends on a wire and the I-V graphs of a resistor, lamp and diode', 3),
  ('5054', '15', '15.4', 'Calculate electrical power and energy using P = IV and E = IVt', 4),

  ('5054', '16', '16.1', 'Draw and interpret circuit diagrams using standard symbols', 1),
  ('5054', '16', '16.2', 'Calculate current, potential difference and resistance in series and parallel circuits', 2),
  ('5054', '16', '16.3', 'Describe light-dependent resistors and thermistors and their uses', 3),
  ('5054', '16', '16.4', 'Explain how a potential divider gives a variable output voltage', 4),

  ('5054', '17', '17.1', 'Describe the uses and hazards of mains electricity', 1),
  ('5054', '17', '17.2', 'Explain the roles of fuses, circuit breakers, earthing and double insulation', 2),
  ('5054', '17', '17.3', 'Calculate the cost of electrical energy in kilowatt-hours', 3),

  ('5054', '18', '18.1', 'Describe magnetic materials, poles and the field around a magnet', 1),
  ('5054', '18', '18.2', 'Describe the magnetic field around a current-carrying wire and a solenoid', 2),
  ('5054', '18', '18.3', 'Describe the force on a current-carrying conductor and how a d.c. motor works', 3),
  ('5054', '18', '18.4', 'Describe electromagnets and their uses', 4),

  ('5054', '19', '19.1', 'Describe induced e.m.f. and the factors that change its size', 1),
  ('5054', '19', '19.2', 'Explain how an a.c. generator works', 2),
  ('5054', '19', '19.3', 'Explain transformers, the turns ratio and high-voltage power transmission', 3),

  ('5054', '20', '20.1', 'Describe the nuclear model of the atom and the evidence from alpha-particle scattering', 1),
  ('5054', '20', '20.2', 'Use proton number, nucleon number and isotope notation', 2),

  ('5054', '21', '21.1', 'Compare alpha, beta and gamma radiation: nature, penetration and ionising effect', 1),
  ('5054', '21', '21.2', 'Describe how radiation is detected and what background radiation is', 2),
  ('5054', '21', '21.3', 'Explain radioactive decay and half-life, and use half-life in calculations', 3),
  ('5054', '21', '21.4', 'Describe the uses of radioactive materials and the safety precautions needed', 4)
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

commit;
