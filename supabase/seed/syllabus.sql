-- Topic map for O Level Mathematics (4024) and Physics (5054).
--
-- STATUS: DRAFT. The topic and point wording is our own, based on the public structure of
-- the two syllabuses (not copied from Cambridge text). A subject teacher must verify
-- coverage before this is treated as final.
--
-- Safe to re-run: every insert upserts on the natural key, so edits here update existing
-- rows and keep their ids. Rows removed from this file are NOT deleted from the database.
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
  ('4024', '1',  'Number',                         1),
  ('4024', '2',  'Sets',                           2),
  ('4024', '3',  'Algebraic manipulation',         3),
  ('4024', '4',  'Equations and inequalities',     4),
  ('4024', '5',  'Sequences and variation',        5),
  ('4024', '6',  'Graphs and functions',           6),
  ('4024', '7',  'Geometry',                       7),
  ('4024', '8',  'Mensuration',                    8),
  ('4024', '9',  'Coordinate geometry',            9),
  ('4024', '10', 'Trigonometry',                  10),
  ('4024', '11', 'Vectors',                       11),
  ('4024', '12', 'Matrices and transformations',  12),
  ('4024', '13', 'Probability',                   13),
  ('4024', '14', 'Statistics',                    14),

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
  -- Mathematics 4024
  ('4024', '1', '1.1', 'Classify integers, primes, factors, multiples, squares, cubes and roots, and find the HCF and LCM', 1),
  ('4024', '1', '1.2', 'Work with fractions, decimals and percentages and convert between them', 2),
  ('4024', '1', '1.3', 'Use ratio, proportion, rates and speed in context', 3),
  ('4024', '1', '1.4', 'Calculate percentage change, simple and compound interest, and profit and loss', 4),
  ('4024', '1', '1.5', 'Apply the laws of indices and write numbers in standard form', 5),
  ('4024', '1', '1.6', 'Round, estimate and give answers to a stated degree of accuracy', 6),

  ('4024', '2', '2.1', 'Use set language and notation: elements, subsets, union, intersection and complement', 1),
  ('4024', '2', '2.2', 'Represent sets and their relationships on Venn diagrams', 2),
  ('4024', '2', '2.3', 'Solve counting problems using Venn diagrams', 3),

  ('4024', '3', '3.1', 'Substitute into and simplify algebraic expressions', 1),
  ('4024', '3', '3.2', 'Expand brackets and factorise expressions, including quadratics and differences of two squares', 2),
  ('4024', '3', '3.3', 'Simplify, add, subtract, multiply and divide algebraic fractions', 3),
  ('4024', '3', '3.4', 'Apply the laws of indices to algebraic terms', 4),
  ('4024', '3', '3.5', 'Change the subject of a formula', 5),

  ('4024', '4', '4.1', 'Solve linear equations, including those formed from word problems', 1),
  ('4024', '4', '4.2', 'Solve pairs of simultaneous linear equations', 2),
  ('4024', '4', '4.3', 'Solve quadratic equations by factorising, completing the square and the formula', 3),
  ('4024', '4', '4.4', 'Solve linear inequalities and show the solution on a number line', 4),
  ('4024', '4', '4.5', 'Solve equations that contain algebraic fractions', 5),

  ('4024', '5', '5.1', 'Continue number patterns and find the nth term of a sequence', 1),
  ('4024', '5', '5.2', 'Solve problems involving direct and inverse variation', 2),

  ('4024', '6', '6.1', 'Plot and interpret linear, quadratic and reciprocal graphs', 1),
  ('4024', '6', '6.2', 'Read values, gradients and turning points from a graph', 2),
  ('4024', '6', '6.3', 'Interpret distance-time and speed-time graphs', 3),
  ('4024', '6', '6.4', 'Use function notation and find inverse and composite functions', 4),
  ('4024', '6', '6.5', 'Solve equations and inequalities graphically', 5),

  ('4024', '7', '7.1', 'Use angle facts for lines, triangles, parallel lines and polygons', 1),
  ('4024', '7', '7.2', 'Apply the angle and tangent properties of circles', 2),
  ('4024', '7', '7.3', 'Recognise congruent and similar shapes and use scale factors for lengths, areas and volumes', 3),
  ('4024', '7', '7.4', 'Identify line symmetry and rotational symmetry', 4),
  ('4024', '7', '7.5', 'Construct triangles and loci, and use scale drawings and bearings', 5),

  ('4024', '8', '8.1', 'Calculate the perimeter and area of plane shapes, including circles, sectors and compound shapes', 1),
  ('4024', '8', '8.2', 'Calculate the surface area and volume of prisms, cylinders, pyramids, cones and spheres', 2),
  ('4024', '8', '8.3', 'Convert between units of length, area, volume and capacity', 3),

  ('4024', '9', '9.1', 'Find the gradient, length and midpoint of a line segment', 1),
  ('4024', '9', '9.2', 'Find and use the equation of a straight line', 2),
  ('4024', '9', '9.3', 'Use gradients to recognise parallel and perpendicular lines', 3),

  ('4024', '10', '10.1', 'Use sine, cosine and tangent in right-angled triangles', 1),
  ('4024', '10', '10.2', 'Use the sine rule, cosine rule and area formula for any triangle', 2),
  ('4024', '10', '10.3', 'Solve problems with bearings and angles of elevation and depression', 3),
  ('4024', '10', '10.4', 'Solve three-dimensional problems using Pythagoras and trigonometry', 4),

  ('4024', '11', '11.1', 'Write vectors in column form and use vector notation', 1),
  ('4024', '11', '11.2', 'Add and subtract vectors and multiply a vector by a scalar', 2),
  ('4024', '11', '11.3', 'Use vectors to solve geometric problems, including position vectors and parallel lines', 3),

  ('4024', '12', '12.1', 'Add, subtract and multiply matrices, and find the determinant and inverse of a 2 by 2 matrix', 1),
  ('4024', '12', '12.2', 'Describe and perform reflections, rotations, translations and enlargements', 2),
  ('4024', '12', '12.3', 'Use matrices to represent and combine transformations', 3),

  ('4024', '13', '13.1', 'Calculate the probability of a single event', 1),
  ('4024', '13', '13.2', 'Find the probability of combined events using lists, tables and tree diagrams', 2),
  ('4024', '13', '13.3', 'Use relative frequency to estimate probability', 3),

  ('4024', '14', '14.1', 'Collect and organise data in tally charts and frequency tables', 1),
  ('4024', '14', '14.2', 'Draw and interpret bar charts, pie charts, histograms and cumulative frequency graphs', 2),
  ('4024', '14', '14.3', 'Calculate the mean, median, mode and range, including from grouped data', 3),
  ('4024', '14', '14.4', 'Compare data sets using averages and measures of spread', 4),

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

commit;
