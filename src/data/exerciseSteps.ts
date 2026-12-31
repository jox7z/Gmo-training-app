/**
 * Cómo se hace cada ejercicio: tres o cuatro pasos cortos, escritos por GMO.
 * Orden fijo: colocarse, hacer el esfuerzo, volver. Un paso, una acción; sin tecnicismos.
 */
export const EXERCISE_STEPS: Readonly<Record<string, readonly string[]>> = {
  'bench-press': [
    'Apoya bien los pies y junta los omóplatos.',
    'Agarra la barra algo más ancho que los hombros.',
    'Bájala controlada hasta el pecho.',
    'Empuja hasta estirar los brazos.',
  ],
  'incline-bench-press': [
    'Pon la banca a unos 30° y junta los omóplatos.',
    'Baja la barra a la parte alta del pecho.',
    'Empuja hasta estirar los brazos.',
  ],
  'decline-bench-press': [
    'Asegura las piernas y junta los omóplatos.',
    'Baja la barra a la parte baja del pecho.',
    'Empuja hasta estirar los brazos.',
  ],
  'incline-db-press': [
    'Pon la banca a unos 30° y las mancuernas a los lados del pecho.',
    'Empuja hacia arriba hasta estirar los brazos.',
    'Baja lento hasta sentir que el pecho se estira.',
  ],
  'flat-db-press': [
    'Acuéstate con las mancuernas a los lados del pecho.',
    'Empuja hacia arriba hasta estirar los brazos.',
    'Baja lento, con los codos algo cerrados.',
  ],
  'decline-db-press': [
    'Asegura las piernas y pon las mancuernas junto al pecho bajo.',
    'Empuja hasta estirar los brazos.',
    'Baja lento y sin rebotar.',
  ],
  'smith-bench-press': [
    'Coloca la banca para que la barra baje a mitad del pecho.',
    'Gira la barra para soltarla y bájala controlada.',
    'Empuja hasta estirar los brazos.',
  ],
  'chest-press-machine': [
    'Ajusta el asiento: agarraderas a la altura del pecho.',
    'Pega la espalda y empuja al frente.',
    'Vuelve lento, sin que las pesas choquen.',
  ],
  'db-fly': [
    'Acuéstate con las mancuernas arriba y los codos un poco doblados.',
    'Abre los brazos hasta sentir que el pecho se estira.',
    'Ciérralos como si abrazaras un barril.',
  ],
  'incline-db-fly': [
    'Pon la banca a unos 30° y las mancuernas arriba.',
    'Abre los brazos con los codos un poco doblados.',
    'Ciérralos arriba apretando el pecho.',
  ],
  'cable-fly': [
    'Toma los agarres, brazos abiertos, y da un paso al frente.',
    'Abre los brazos con los codos un poco doblados.',
    'Junta las manos al frente y aprieta el pecho.',
  ],
  'cable-crossover': [
    'Pon las poleas arriba e inclínate un poco al frente.',
    'Lleva las manos abajo y al centro.',
    'Aprieta el pecho y vuelve lento.',
  ],
  'low-cable-fly': [
    'Pon las poleas abajo y da un paso al frente.',
    'Sube las manos hasta juntarlas a la altura del pecho.',
    'Aprieta y baja lento.',
  ],
  'pec-deck': [
    'Ajusta el asiento: codos a la altura del pecho.',
    'Junta los brazos al frente y aprieta un segundo.',
    'Abre lento, sin pasarte atrás.',
  ],
  'push-up': [
    'Pon las manos algo más anchas que los hombros.',
    'Aprieta abdomen y glúteos: cuerpo en línea recta.',
    'Baja el pecho casi hasta el suelo.',
    'Empuja hasta estirar los brazos.',
  ],
  'chest-dips': [
    'Sube con los brazos estirados e inclina el torso al frente.',
    'Baja hasta que los codos queden a 90°.',
    'Empuja sin perder la inclinación.',
  ],
  'pull-up': [
    'Cuélgate con las palmas al frente, algo más ancho que los hombros.',
    'Baja los hombros y tira con los codos.',
    'Sube hasta pasar la barbilla de la barra.',
    'Baja lento hasta estirar los brazos.',
  ],
  'chin-up': [
    'Cuélgate con las palmas hacia ti, al ancho de los hombros.',
    'Lleva el pecho hacia la barra.',
    'Baja lento hasta estirar los brazos.',
  ],
  'assisted-pull-up': [
    'Elige la ayuda: más peso, más fácil.',
    'Apoya las rodillas y cuélgate con los brazos estirados.',
    'Sube hasta pasar la barbilla y baja lento.',
  ],
  'inverted-row': [
    'Ponte bajo la barra con el cuerpo recto y los talones apoyados.',
    'Tira hasta que el pecho llegue a la barra.',
    'Baja lento, sin dejar caer la cadera.',
  ],
  'barbell-row': [
    'Inclina el torso con la espalda recta y las rodillas un poco dobladas.',
    'Tira de la barra hacia el abdomen.',
    'Junta los omóplatos arriba.',
    'Baja lento, sin mover el torso.',
  ],
  'pendlay-row': [
    'Pon el torso paralelo al suelo y la espalda recta.',
    'Tira de la barra al pecho con fuerza.',
    'Déjala en el suelo entre una repetición y otra.',
  ],
  't-bar-row': [
    'Inclina el torso con la espalda recta.',
    'Tira del agarre hacia el pecho.',
    'Aprieta la espalda y baja lento.',
  ],
  'single-arm-db-row': [
    'Apoya una mano y una rodilla en la banca.',
    'Lleva la mancuerna hacia la cadera, codo pegado.',
    'Baja lento sin girar el torso y cambia de lado.',
  ],
  'chest-supported-row': [
    'Apoya el pecho en la banca inclinada y deja colgar los brazos.',
    'Tira con los codos hacia atrás.',
    'Junta los omóplatos y baja lento.',
  ],
  'seated-cable-row': [
    'Siéntate con la espalda recta y las rodillas un poco dobladas.',
    'Lleva el agarre al abdomen.',
    'Junta los omóplatos y vuelve lento.',
  ],
  'machine-row': [
    'Siéntate recto y toma las agarraderas con los brazos estirados.',
    'Tira con los codos hacia atrás.',
    'Junta los omóplatos y vuelve lento.',
  ],
  'lat-pulldown': [
    'Ajusta el rodillo sobre los muslos.',
    'Lleva la barra a la parte alta del pecho.',
    'Piensa en bajar los codos, no las manos.',
    'Sube lento hasta estirar los brazos.',
  ],
  'close-grip-lat-pulldown': [
    'Toma el agarre cerrado con las palmas enfrentadas.',
    'Tira hacia el pecho con los codos pegados.',
    'Sube lento hasta estirar los brazos.',
  ],
  'straight-arm-pulldown': [
    'De pie, inclina un poco el torso y estira los brazos.',
    'Lleva la barra a los muslos sin doblar los codos.',
    'Sube lento hasta sentir que la espalda se estira.',
  ],
  'db-pullover': [
    'Acuéstate y sujeta una mancuerna sobre el pecho.',
    'Bájala detrás de la cabeza, codos un poco doblados.',
    'Vuelve hasta dejarla sobre el pecho.',
  ],
  'face-pull': [
    'Pon la polea a la altura de la cara, con cuerda.',
    'Tira hacia la cara y separa las manos.',
    'Aguanta un segundo con los codos altos y vuelve lento.',
  ],
  'back-extension': [
    'Apoya la cadera en el borde y asegura los pies.',
    'Baja el torso con la espalda recta.',
    'Sube hasta quedar en línea con las piernas, no más.',
  ],
  'rack-pull': [
    'Pon la barra en los soportes, a la altura de las rodillas.',
    'Saca el pecho y aprieta el abdomen.',
    'Ponte de pie empujando la cadera al frente.',
    'Baja con la espalda recta.',
  ],
  'barbell-shrug': [
    'De pie, sujeta la barra con los brazos estirados.',
    'Sube los hombros hacia las orejas.',
    'Aguanta un segundo y baja lento.',
  ],
  'db-shrug': [
    'De pie, una mancuerna a cada lado.',
    'Sube los hombros hacia las orejas, sin doblar los codos.',
    'Aguanta un segundo y baja lento.',
  ],
  'overhead-press': [
    'Apoya la barra en los hombros, manos justo por fuera.',
    'Aprieta abdomen y glúteos.',
    'Empuja la barra por encima de la cabeza.',
    'Baja controlado hasta los hombros.',
  ],
  'seated-db-shoulder-press': [
    'Siéntate con la espalda apoyada y las mancuernas en los hombros.',
    'Empuja hacia arriba hasta estirar los brazos.',
    'Baja lento hasta la altura de las orejas.',
  ],
  'arnold-press': [
    'Empieza con las mancuernas al frente y las palmas hacia ti.',
    'Gira las palmas al frente mientras empujas arriba.',
    'Baja girando de vuelta.',
  ],
  'machine-shoulder-press': [
    'Ajusta el asiento: agarraderas a la altura de los hombros.',
    'Pega la espalda y empuja hacia arriba.',
    'Baja lento, sin que las pesas choquen.',
  ],
  'smith-shoulder-press': [
    'Siéntate con la barra justo delante de la cara.',
    'Baja la barra hasta la altura de la barbilla.',
    'Empuja hasta estirar los brazos.',
  ],
  'push-press': [
    'Apoya la barra en los hombros.',
    'Dobla un poco las rodillas.',
    'Estira las piernas de golpe y empuja la barra arriba.',
    'Bájala a los hombros con control.',
  ],
  'landmine-press': [
    'Sujeta el extremo de la barra junto al hombro.',
    'Empuja hacia arriba y al frente.',
    'Baja lento sin torcer el torso y cambia de lado.',
  ],
  'front-raise': [
    'De pie, mancuernas delante de los muslos.',
    'Sube al frente hasta la altura de los hombros.',
    'Baja lento, sin balancearte.',
  ],
  'lateral-raise': [
    'De pie, mancuernas a los lados y codos un poco doblados.',
    'Sube los brazos hasta la altura de los hombros.',
    'Baja lento, sin balancearte.',
  ],
  'cable-lateral-raise': [
    'Pon la polea abajo y colócate de lado.',
    'Sube el brazo hasta la altura del hombro.',
    'Baja lento y cambia de lado.',
  ],
  'machine-lateral-raise': [
    'Apoya los brazos en las almohadillas.',
    'Sube con los codos hasta la altura de los hombros.',
    'Baja lento.',
  ],
  'upright-row': [
    'Sujeta la barra al ancho de los hombros.',
    'Súbela pegada al cuerpo, guiando con los codos.',
    'Para a la altura del pecho y baja lento.',
  ],
  'rear-delt-fly': [
    'Inclina el torso con la espalda recta.',
    'Abre los brazos a los lados, codos un poco doblados.',
    'Aprieta detrás de los hombros y baja lento.',
  ],
  'reverse-pec-deck': [
    'Siéntate de frente al respaldo, con el pecho apoyado.',
    'Abre los brazos hacia atrás.',
    'Aprieta detrás de los hombros y vuelve lento.',
  ],
  'cable-rear-delt-fly': [
    'Pon las poleas a la altura de la cara y cruza los cables.',
    'Abre los brazos hacia atrás.',
    'Vuelve lento, sin perder la tensión.',
  ],
  'biceps-curl': [
    'De pie, codos pegados al torso.',
    'Sube las mancuernas y aprieta el bíceps.',
    'Baja lento hasta estirar los brazos.',
  ],
  'barbell-curl': [
    'Agarra la barra con las palmas al frente, al ancho de los hombros.',
    'Sube sin mover los codos.',
    'Baja lento hasta estirar los brazos.',
  ],
  'ez-bar-curl': [
    'Agarra la barra por las curvas, codos pegados.',
    'Sube sin mover los codos.',
    'Baja lento hasta estirar los brazos.',
  ],
  'hammer-curl': [
    'De pie, con las palmas mirándose.',
    'Sube las mancuernas sin girar las muñecas.',
    'Baja lento, codos quietos.',
  ],
  'incline-db-curl': [
    'Siéntate en la banca inclinada y deja colgar los brazos.',
    'Sube las mancuernas sin adelantar los codos.',
    'Baja hasta estirar del todo.',
  ],
  'preacher-curl': [
    'Apoya los brazos en el banco.',
    'Sube la barra hasta apretar el bíceps.',
    'Baja lento, sin dejarla caer.',
  ],
  'concentration-curl': [
    'Siéntate y apoya el codo en el muslo.',
    'Sube la mancuerna hacia el hombro.',
    'Aprieta un segundo, baja lento y cambia de brazo.',
  ],
  'cable-curl': [
    'Pon la polea abajo y pega los codos.',
    'Sube el agarre sin mover los codos.',
    'Baja lento, sin soltar la tensión.',
  ],
  'machine-biceps-curl': [
    'Ajusta el asiento y apoya bien los brazos.',
    'Dobla los codos hasta apretar el bíceps.',
    'Baja lento.',
  ],
  'spider-curl': [
    'Apoya el pecho en el banco y deja colgar los brazos.',
    'Sube el peso sin mover los codos.',
    'Aprieta arriba y baja lento.',
  ],
  'reverse-curl': [
    'Agarra la barra con las palmas hacia abajo.',
    'Sube con las muñecas rectas y los codos pegados.',
    'Baja lento.',
  ],
  'triceps-pushdown': [
    'Pega los codos al torso.',
    'Empuja la barra hacia abajo hasta estirar los brazos.',
    'Sube lento hasta que los codos queden a 90°.',
  ],
  'rope-pushdown': [
    'Toma la cuerda con los codos pegados.',
    'Empuja hacia abajo y separa las manos al final.',
    'Sube lento, codos quietos.',
  ],
  'skull-crusher': [
    'Acuéstate con la barra sobre el pecho, brazos estirados.',
    'Dobla solo los codos y bájala hacia la frente.',
    'Estira los brazos sin abrir los codos.',
  ],
  'close-grip-bench-press': [
    'Agarra la barra al ancho de los hombros.',
    'Bájala al pecho con los codos cerca del cuerpo.',
    'Empuja hasta estirar los brazos.',
  ],
  'overhead-cable-extension': [
    'De espaldas a la polea, manos detrás de la cabeza.',
    'Estira los brazos hacia arriba y al frente.',
    'Vuelve lento, con los codos quietos.',
  ],
  'overhead-db-extension': [
    'Sujeta una mancuerna con las dos manos sobre la cabeza.',
    'Bájala por detrás doblando los codos.',
    'Estira los brazos sin abrir los codos.',
  ],
  'triceps-kickback': [
    'Inclina el torso y pega el codo al cuerpo.',
    'Estira el brazo hacia atrás.',
    'Aprieta un segundo, vuelve lento y cambia de brazo.',
  ],
  'machine-triceps-extension': [
    'Apoya los codos en la almohadilla.',
    'Estira los brazos hasta el final.',
    'Vuelve lento.',
  ],
  'bench-dips': [
    'Apoya las manos en el banco, junto a la cadera.',
    'Baja hasta que los codos queden a 90°.',
    'Empuja con la espalda cerca del banco.',
  ],
  'diamond-push-up': [
    'Junta las manos bajo el pecho, en forma de diamante.',
    'Baja con los codos cerca del cuerpo.',
    'Empuja hasta estirar los brazos.',
  ],
  'squat': [
    'Apoya la barra en la parte alta de la espalda.',
    'Pies al ancho de los hombros, puntas un poco afuera.',
    'Baja la cadera con el pecho arriba.',
    'Sube empujando el suelo.',
  ],
  'front-squat': [
    'Apoya la barra delante, sobre los hombros, codos altos.',
    'Baja con el torso recto.',
    'Sube empujando el suelo, sin bajar los codos.',
  ],
  'smith-squat': [
    'Pon los pies un poco por delante de la barra.',
    'Baja hasta que los muslos queden paralelos al suelo.',
    'Sube empujando con todo el pie.',
  ],
  'hack-squat': [
    'Pega la espalda al respaldo, pies al ancho de los hombros.',
    'Baja tanto como puedas sin despegar la cadera.',
    'Empuja con todo el pie.',
  ],
  'goblet-squat': [
    'Sujeta la mancuerna pegada al pecho.',
    'Baja con los codos por dentro de las rodillas.',
    'Sube con el torso recto.',
  ],
  'leg-press': [
    'Pies al ancho de los hombros en la plataforma.',
    'Baja lento, sin despegar la cadera del asiento.',
    'Empuja sin bloquear las rodillas.',
  ],
  'leg-extension': [
    'Ajusta el rodillo justo encima de los pies.',
    'Estira las rodillas y aprieta un segundo.',
    'Baja lento.',
  ],
  'lunges': [
    'Da un paso largo al frente.',
    'Baja hasta que la rodilla de atrás casi toque el suelo.',
    'Empuja con el pie de adelante para volver y cambia de pierna.',
  ],
  'walking-lunges': [
    'Da un paso largo y baja la rodilla de atrás.',
    'Empuja con el pie de adelante.',
    'Sigue caminando con la otra pierna, torso recto.',
  ],
  'bulgarian-split-squat': [
    'Apoya el pie de atrás en la banca.',
    'Baja recto, con el peso en la pierna de adelante.',
    'Sube empujando con todo el pie y luego cambia de pierna.',
  ],
  'step-up': [
    'Apoya todo el pie en el cajón.',
    'Sube empujando solo con esa pierna.',
    'Baja lento, sin dejarte caer, y cambia de pierna.',
  ],
  'sissy-squat': [
    'Sujétate de algo firme y levanta los talones.',
    'Lleva las rodillas al frente e inclina el cuerpo atrás en línea recta.',
    'Sube apretando los muslos.',
  ],
  'romanian-deadlift': [
    'De pie, barra pegada a los muslos.',
    'Lleva la cadera atrás con la espalda recta.',
    'Baja hasta sentir que se estira detrás del muslo.',
    'Sube empujando la cadera al frente.',
  ],
  'db-romanian-deadlift': [
    'De pie, mancuernas delante de los muslos.',
    'Lleva la cadera atrás con la espalda recta.',
    'Baja hasta sentir el estiramiento y sube con la cadera.',
  ],
  'stiff-leg-deadlift': [
    'De pie, piernas casi estiradas.',
    'Baja la barra pegada a las piernas, espalda recta.',
    'Sube apretando los glúteos.',
  ],
  'leg-curl': [
    'Acuéstate con el rodillo justo encima de los talones.',
    'Lleva los talones hacia los glúteos.',
    'Baja lento, sin levantar la cadera.',
  ],
  'seated-leg-curl': [
    'Ajusta el rodillo de arriba sobre los muslos.',
    'Lleva los talones abajo y atrás.',
    'Vuelve lento.',
  ],
  'good-morning': [
    'Apoya la barra en la parte alta de la espalda.',
    'Lleva la cadera atrás e inclina el torso, espalda recta.',
    'Sube apretando los glúteos.',
  ],
  'nordic-curl': [
    'Arrodíllate con los tobillos bien sujetos.',
    'Baja el cuerpo recto lo más lento que puedas.',
    'Frena con las manos y empújate para volver.',
  ],
  'glute-ham-raise': [
    'Asegura los pies y apoya los muslos en la almohadilla.',
    'Baja el torso con el cuerpo recto.',
    'Sube doblando las rodillas.',
  ],
  'hip-thrust': [
    'Apoya la espalda alta en la banca y la barra en la cadera.',
    'Sube la cadera hasta quedar en línea recta.',
    'Aprieta los glúteos un segundo y baja lento.',
  ],
  'machine-hip-thrust': [
    'Apoya la espalda y ajusta el cinturón a la cadera.',
    'Empuja la cadera hacia arriba.',
    'Aprieta los glúteos y baja lento.',
  ],
  'glute-bridge': [
    'Acuéstate con las rodillas dobladas y los pies cerca.',
    'Sube la cadera empujando con los talones.',
    'Aprieta los glúteos un segundo y baja.',
  ],
  'sumo-deadlift': [
    'Abre bien los pies, puntas hacia afuera.',
    'Agarra la barra por dentro de las rodillas.',
    'Saca el pecho y sube empujando el suelo.',
    'Baja con la espalda recta.',
  ],
  'cable-kickback': [
    'Pon la tobillera en la polea baja y sujétate.',
    'Lleva la pierna atrás sin arquear la espalda.',
    'Aprieta el glúteo, vuelve lento y cambia de pierna.',
  ],
  'cable-pull-through': [
    'De espaldas a la polea, toma la cuerda entre las piernas.',
    'Lleva la cadera atrás con la espalda recta.',
    'Empuja la cadera al frente y aprieta los glúteos.',
  ],
  'hip-abduction-machine': [
    'Siéntate con la espalda apoyada.',
    'Abre las piernas contra las almohadillas.',
    'Aguanta un segundo y cierra lento.',
  ],
  'standing-calf': [
    'Apoya la punta de los pies en el escalón.',
    'Sube los talones todo lo que puedas.',
    'Aguanta un segundo y baja hasta estirar.',
  ],
  'seated-calf-raise': [
    'Siéntate con la almohadilla sobre las rodillas.',
    'Sube los talones todo lo que puedas.',
    'Baja lento hasta estirar.',
  ],
  'calf-press': [
    'Apoya la mitad delantera de los pies y deja puestos los seguros.',
    'Empuja con los tobillos, rodillas casi estiradas y sin bloquearlas.',
    'Vuelve lento hasta estirar.',
  ],
  'smith-calf-raise': [
    'Pon la barra en la espalda y las puntas en un escalón.',
    'Sube los talones todo lo que puedas.',
    'Baja lento hasta estirar.',
  ],
  'single-leg-calf-raise': [
    'Apoya la punta de un pie en el escalón y sujétate.',
    'Sube el talón todo lo que puedas.',
    'Baja lento hasta estirar y cambia de pierna.',
  ],
  'plank': [
    'Apoya antebrazos y puntas de los pies.',
    'Aprieta abdomen y glúteos: cuerpo en línea recta.',
    'Respira y aguanta, sin hundir la cadera.',
  ],
  'side-plank': [
    'De lado, apoya el antebrazo bajo el hombro.',
    'Sube la cadera hasta quedar en línea recta.',
    'Aguanta y cambia de lado.',
  ],
  'hanging-leg-raise': [
    'Cuélgate de la barra sin balancearte.',
    'Sube las piernas llevando la cadera hacia arriba.',
    'Baja lento.',
  ],
  'lying-leg-raise': [
    'Acuéstate con la espalda baja pegada al suelo.',
    'Sube las piernas juntas.',
    'Baja lento, sin llegar a tocar el suelo.',
  ],
  'crunch': [
    'Acuéstate con las rodillas dobladas.',
    'Despega los hombros apretando el abdomen.',
    'Baja lento, sin tirar del cuello.',
  ],
  'bicycle-crunch': [
    'Acuéstate con las manos junto a la cabeza y las piernas en alto.',
    'Lleva un codo hacia la rodilla contraria.',
    'Alterna lento, sin tirar del cuello.',
  ],
  'decline-sit-up': [
    'Asegura los pies en la banca declinada.',
    'Sube el torso apretando el abdomen.',
    'Baja lento.',
  ],
  'cable-crunch': [
    'Arrodíllate con la cuerda junto a la cabeza.',
    'Dobla el torso llevando los codos a los muslos.',
    'Sube lento, sin mover la cadera.',
  ],
  'machine-crunch': [
    'Ajusta el asiento y toma las agarraderas.',
    'Dobla el torso apretando el abdomen.',
    'Vuelve lento.',
  ],
  'russian-twist': [
    'Siéntate con el torso inclinado atrás.',
    'Gira el torso de un lado al otro.',
    'Mueve los hombros, no solo los brazos.',
  ],
  'mountain-climbers': [
    'Ponte en plancha con los brazos estirados.',
    'Lleva una rodilla al pecho y cambia rápido.',
    'Mantén la cadera baja.',
  ],
  'dead-bug': [
    'Boca arriba, brazos al techo y rodillas a 90°.',
    'Baja un brazo y la pierna contraria.',
    'Vuelve y cambia, con la espalda baja pegada al suelo.',
  ],
  'ab-wheel': [
    'Arrodíllate con las manos en la rueda.',
    'Rueda al frente con el abdomen apretado.',
    'Vuelve antes de que se arquee la espalda.',
  ],
  'pallof-press': [
    'De lado a la polea, agarre pegado al pecho.',
    'Estira los brazos al frente sin dejar que te gire.',
    'Aguanta un segundo, vuelve y cambia de lado.',
  ],
  'deadlift': [
    'Pon los pies bajo la barra, al ancho de la cadera.',
    'Agárrala, saca el pecho y aprieta el abdomen.',
    'Sube empujando el suelo, con la barra pegada.',
    'Baja con la espalda recta.',
  ],
  'trap-bar-deadlift': [
    'Ponte en el centro de la barra.',
    'Toma las agarraderas, saca el pecho y aprieta el abdomen.',
    'Ponte de pie empujando el suelo.',
    'Baja con la espalda recta.',
  ],
  'clean-and-press': [
    'Agarra la barra del suelo con la espalda recta.',
    'Empuja el suelo y súbela pegada al cuerpo hasta los hombros.',
    'Empújala por encima de la cabeza.',
    'Bájala por pasos, con control.',
  ],
  'thruster': [
    'Apoya la barra delante, sobre los hombros.',
    'Baja en sentadilla.',
    'Sube rápido y empuja la barra arriba en el mismo impulso.',
  ],
  'kettlebell-swing': [
    'Toma la kettlebell y llévala entre las piernas.',
    'Empuja la cadera al frente de golpe.',
    'Deja que suba sola hasta el pecho.',
    'Al bajar, lleva la cadera atrás.',
  ],
  'turkish-getup': [
    'Acuéstate con la kettlebell arriba y el brazo estirado.',
    'Apóyate en el codo y luego en la mano.',
    'Pasa la pierna por debajo hasta quedar de rodillas.',
    'Ponte de pie sin dejar de mirarla, vuelve igual y cambia de lado.',
  ],
  'farmers-walk': [
    'Toma un peso en cada mano.',
    'Hombros atrás y abdomen apretado.',
    'Camina recto, con pasos cortos.',
  ],
  'burpee': [
    'Baja las manos al suelo y lleva los pies atrás.',
    'Haz una flexión.',
    'Vuelve los pies hacia las manos y salta.',
  ],
  'incline-chest-press-machine': [
    'Ajusta el asiento: agarraderas junto al pecho alto.',
    'Empuja hacia arriba y al frente.',
    'Vuelve lento, sin que las pesas choquen.',
  ],
  'decline-chest-press-machine': [
    'Ajusta el asiento: agarraderas junto al pecho bajo.',
    'Empuja hasta casi estirar los brazos.',
    'Vuelve lento.',
  ],
  'smith-incline-press': [
    'Pon la banca a unos 30° bajo la barra.',
    'Bájala a la parte alta del pecho.',
    'Empuja hasta estirar los brazos.',
  ],
  'smith-decline-press': [
    'Asegura las piernas en la banca declinada.',
    'Baja la barra a la parte baja del pecho.',
    'Empuja hasta estirar los brazos.',
  ],
  'incline-cable-press': [
    'Pon la banca inclinada entre las poleas bajas.',
    'Empuja hacia arriba y junta las manos.',
    'Baja lento hasta el pecho.',
  ],
  'incline-cable-fly': [
    'Acuéstate en la banca inclinada, entre las poleas.',
    'Abre los brazos con los codos un poco doblados.',
    'Ciérralos arriba apretando el pecho.',
  ],
  'single-arm-cable-crossover': [
    'Colócate de lado a la polea y toma un agarre.',
    'Cruza el brazo por delante del pecho.',
    'Aprieta, vuelve lento y cambia de lado.',
  ],
  'floor-press': [
    'Acuéstate en el suelo con las rodillas dobladas.',
    'Baja la barra hasta que los codos toquen el suelo.',
    'Haz una pausa y empuja.',
  ],
  'db-floor-press': [
    'Acuéstate en el suelo con las mancuernas arriba.',
    'Baja hasta que los codos toquen el suelo.',
    'Haz una pausa y empuja.',
  ],
  'wide-grip-bench-press': [
    'Agarra la barra algo más ancho que en el press de banca normal.',
    'Bájala controlada a mitad del pecho.',
    'Empuja hasta estirar los brazos.',
  ],
  'one-arm-db-press': [
    'Acuéstate con una mancuerna y pies bien apoyados.',
    'Empuja hacia arriba sin girar el torso.',
    'Baja lento y cambia de lado.',
  ],
  'incline-push-up': [
    'Apoya las manos en un banco o cajón.',
    'Baja el pecho con el cuerpo recto.',
    'Empuja hasta estirar los brazos.',
  ],
  'decline-push-up': [
    'Apoya los pies en un banco y las manos en el suelo.',
    'Baja el pecho con el cuerpo recto.',
    'Empuja hasta estirar los brazos.',
  ],
  'wide-push-up': [
    'Pon las manos bien separadas.',
    'Baja el pecho con el cuerpo recto.',
    'Empuja hasta estirar los brazos.',
  ],
  'wide-grip-lat-pulldown': [
    'Agarra la barra bien ancho y ajusta el rodillo.',
    'Llévala a la parte alta del pecho con los codos hacia abajo.',
    'Sube lento hasta estirar los brazos.',
  ],
  'underhand-pulldown': [
    'Agarra la barra con las palmas hacia ti.',
    'Llévala al pecho con los codos cerca del cuerpo.',
    'Sube lento hasta estirar los brazos.',
  ],
  'v-bar-pulldown': [
    'Toma el triángulo e inclínate un poco atrás.',
    'Llévalo al pecho con los codos pegados.',
    'Sube lento hasta estirar los brazos.',
  ],
  'one-arm-lat-pulldown': [
    'Toma un agarre con una mano, brazo estirado arriba.',
    'Lleva el codo hacia la cadera.',
    'Sube lento hasta estirar y cambia de lado.',
  ],
  'smith-row': [
    'Inclina el torso con la espalda recta.',
    'Tira de la barra hacia el abdomen.',
    'Junta los omóplatos y baja lento.',
  ],
  'reverse-grip-row': [
    'Agarra la barra con las palmas al frente e inclina el torso.',
    'Tira hacia el abdomen con los codos pegados.',
    'Baja lento, espalda recta.',
  ],
  'two-arm-db-row': [
    'Inclina el torso con la espalda recta.',
    'Lleva las dos mancuernas hacia la cadera.',
    'Junta los omóplatos y baja lento.',
  ],
  'seated-one-arm-cable-row': [
    'Frente a la polea, toma el agarre con una mano y estira el brazo.',
    'Lleva el codo hacia atrás, pegado al cuerpo.',
    'Vuelve lento y cambia de lado.',
  ],
  'leverage-high-row': [
    'Apoya el pecho y toma las agarraderas de arriba.',
    'Tira hacia abajo y atrás con los codos.',
    'Vuelve lento hasta estirar los brazos.',
  ],
  'machine-shrug': [
    'Toma las agarraderas con los brazos estirados.',
    'Sube los hombros hacia las orejas.',
    'Aguanta un segundo y baja lento.',
  ],
  'cable-shrug': [
    'De pie frente a la polea baja, brazos estirados.',
    'Sube los hombros hacia las orejas.',
    'Aguanta un segundo y baja lento.',
  ],
  'rope-straight-arm-pulldown': [
    'Toma la cuerda arriba, con los brazos estirados.',
    'Llévala a los muslos sin doblar los codos.',
    'Sube lento hasta sentir que la espalda se estira.',
  ],
  'barbell-pullover': [
    'Acuéstate con la barra sobre el pecho.',
    'Bájala detrás de la cabeza, codos un poco doblados.',
    'Vuelve hasta dejarla sobre el pecho.',
  ],
  'weighted-pull-up': [
    'Asegura el peso al cinturón y cuélgate.',
    'Sube hasta pasar la barbilla de la barra.',
    'Baja lento hasta estirar los brazos.',
  ],
  'seated-barbell-press': [
    'Siéntate con la espalda apoyada y la barra en los hombros.',
    'Empuja por encima de la cabeza.',
    'Baja lento hasta la barbilla.',
  ],
  'cable-shoulder-press': [
    'Siéntate entre las poleas, agarres junto a los hombros.',
    'Empuja hacia arriba hasta estirar los brazos.',
    'Baja lento, sin soltar la tensión.',
  ],
  'single-arm-db-shoulder-press': [
    'Lleva una mancuerna al hombro y aprieta el abdomen.',
    'Empuja hacia arriba sin inclinarte.',
    'Baja lento y cambia de lado.',
  ],
  'cable-front-raise': [
    'De espaldas a la polea baja, brazo estirado.',
    'Sube el brazo al frente hasta la altura del hombro.',
    'Baja lento sin balancearte y cambia de brazo.',
  ],
  'barbell-front-raise': [
    'Sujeta la barra delante de los muslos.',
    'Súbela al frente hasta la altura de los hombros.',
    'Baja lento, sin balancearte.',
  ],
  'seated-lateral-raise': [
    'Siéntate recto, mancuernas a los lados.',
    'Sube los brazos hasta la altura de los hombros.',
    'Baja lento.',
  ],
  'one-arm-side-lateral': [
    'Sujétate de un soporte e inclínate un poco.',
    'Sube la mancuerna hasta la altura del hombro.',
    'Baja lento y cambia de lado.',
  ],
  'cable-upright-row': [
    'Toma la barra de la polea baja.',
    'Súbela pegada al cuerpo, guiando con los codos.',
    'Para a la altura del pecho y baja lento.',
  ],
  'db-upright-row': [
    'Sujeta las mancuernas delante de los muslos.',
    'Súbelas pegadas al cuerpo, guiando con los codos.',
    'Para a la altura del pecho y baja lento.',
  ],
  'seated-rear-delt-fly': [
    'Siéntate e inclina el torso sobre los muslos.',
    'Abre los brazos a los lados, codos un poco doblados.',
    'Aprieta detrás de los hombros y baja lento.',
  ],
  'lying-rear-delt-raise': [
    'Boca abajo en la banca, brazos colgando.',
    'Abre los brazos a los lados.',
    'Aprieta detrás de los hombros y baja lento.',
  ],
  'cable-rope-rear-delt-row': [
    'Pon la cuerda a la altura de la cara.',
    'Tira con los codos abiertos y separa las manos.',
    'Vuelve lento.',
  ],
  'cable-hammer-curl': [
    'Toma la cuerda en la polea baja, palmas enfrentadas.',
    'Sube sin mover los codos.',
    'Baja lento hasta estirar los brazos.',
  ],
  'seated-db-curl': [
    'Siéntate recto, brazos estirados.',
    'Sube las mancuernas sin mover los codos.',
    'Baja lento.',
  ],
  'alternating-db-curl': [
    'De pie, una mancuerna en cada mano.',
    'Sube un brazo mientras el otro espera abajo.',
    'Baja lento y cambia.',
  ],
  'zottman-curl': [
    'Sube las mancuernas con las palmas hacia arriba.',
    'Arriba, gira las palmas hacia abajo.',
    'Baja lento así y vuelve a girar.',
  ],
  'drag-curl': [
    'Sujeta la barra pegada al cuerpo.',
    'Súbela rozando el torso, llevando los codos atrás.',
    'Baja por el mismo camino.',
  ],
  'cross-body-hammer-curl': [
    'De pie, palmas mirando al cuerpo.',
    'Sube la mancuerna hacia el hombro contrario.',
    'Baja lento y cambia de brazo.',
  ],
  'cable-preacher-curl': [
    'Apoya los brazos en el banco, frente a la polea baja.',
    'Sube hasta apretar el bíceps.',
    'Baja lento hasta estirar los brazos.',
  ],
  'machine-preacher-curl': [
    'Ajusta el asiento y apoya bien los brazos.',
    'Dobla los codos hasta apretar el bíceps.',
    'Baja lento, sin que las pesas choquen.',
  ],
  'wide-grip-barbell-curl': [
    'Agarra la barra más ancho que los hombros.',
    'Sube sin mover los codos.',
    'Baja lento, sin balancearte.',
  ],
  'v-bar-pushdown': [
    'Toma la barra en V con los codos pegados.',
    'Empuja hacia abajo hasta estirar los brazos.',
    'Sube lento, codos quietos.',
  ],
  'reverse-grip-pushdown': [
    'Toma la barra con las palmas hacia arriba.',
    'Estira los brazos hacia abajo, codos pegados.',
    'Sube lento.',
  ],
  'single-arm-pushdown': [
    'Toma el agarre con una mano, codo pegado.',
    'Estira el brazo hacia abajo.',
    'Sube lento y cambia de lado.',
  ],
  'ez-skull-crusher': [
    'Acuéstate con la barra sobre el pecho.',
    'Dobla solo los codos y bájala hacia la frente.',
    'Estira los brazos sin abrir los codos.',
  ],
  'db-skull-crusher': [
    'Acuéstate con las mancuernas arriba, palmas enfrentadas.',
    'Dobla los codos y bájalas junto a la cabeza.',
    'Estira los brazos sin mover los codos.',
  ],
  'seated-db-triceps-press': [
    'Siéntate y sube una mancuerna con las dos manos.',
    'Bájala detrás de la cabeza.',
    'Estira los brazos, codos hacia arriba.',
  ],
  'dip-machine': [
    'Siéntate y toma las agarraderas, codos atrás.',
    'Empuja hacia abajo hasta estirar los brazos.',
    'Sube lento.',
  ],
  'parallel-bar-dip': [
    'Sube con los brazos estirados y el torso recto.',
    'Baja con los codos hacia atrás hasta 90°.',
    'Empuja hasta estirar los brazos.',
  ],
  'close-grip-db-press': [
    'Acuéstate con las mancuernas juntas sobre el pecho.',
    'Bájalas con los codos pegados.',
    'Empuja hasta estirar los brazos.',
  ],
  'smith-close-grip-press': [
    'Agarra la barra al ancho de los hombros.',
    'Bájala al pecho con los codos cerca del cuerpo.',
    'Empuja hasta estirar los brazos.',
  ],
  'standing-overhead-barbell-extension': [
    'De pie, barra sobre la cabeza y abdomen apretado.',
    'Bájala por detrás doblando los codos.',
    'Estira los brazos sin arquear la espalda.',
  ],
  'box-squat': [
    'Apoya la barra en la espalda, con la caja detrás.',
    'Lleva la cadera atrás hasta sentarte.',
    'Haz una pausa sin relajarte y sube.',
  ],
  'dumbbell-squat': [
    'De pie, una mancuerna a cada lado.',
    'Baja la cadera con el pecho arriba.',
    'Sube empujando con todo el pie.',
  ],
  'barbell-lunge': [
    'Apoya la barra en la parte alta de la espalda.',
    'Da un paso largo y baja la rodilla de atrás.',
    'Empuja con el pie de adelante para volver y cambia de pierna.',
  ],
  'reverse-lunge': [
    'De pie, una mancuerna a cada lado.',
    'Da un paso atrás y baja la rodilla casi al suelo.',
    'Empuja con el pie de adelante para volver y cambia de pierna.',
  ],
  'barbell-walking-lunge': [
    'Apoya la barra en la parte alta de la espalda.',
    'Da un paso largo y baja la rodilla de atrás.',
    'Sigue caminando con la otra pierna, torso recto.',
  ],
  'narrow-stance-leg-press': [
    'Pies juntos en el centro de la plataforma.',
    'Baja lento, sin despegar la cadera.',
    'Empuja sin bloquear las rodillas.',
  ],
  'single-leg-extension': [
    'Ajusta el rodillo encima del pie.',
    'Estira una rodilla y aprieta un segundo.',
    'Baja lento y cambia de pierna.',
  ],
  'barbell-step-up': [
    'Apoya la barra en la espalda y todo el pie en el cajón.',
    'Sube empujando solo con esa pierna.',
    'Baja lento, sin dejarte caer, y cambia de pierna.',
  ],
  'plie-squat': [
    'Abre bien los pies, puntas afuera, mancuerna al centro.',
    'Baja con el torso recto y las rodillas hacia las puntas.',
    'Sube apretando los glúteos.',
  ],
  'standing-leg-curl': [
    'Apoya el muslo y ajusta el rodillo sobre el talón.',
    'Lleva el talón hacia el glúteo.',
    'Baja lento y cambia de pierna.',
  ],
  'single-leg-rdl': [
    'Apóyate en una pierna, rodilla un poco doblada.',
    'Lleva la cadera y la otra pierna atrás, espalda recta.',
    'Sube apretando el glúteo y cambia.',
  ],
  'reverse-hyperextension': [
    'Apoya el torso en el banco, piernas colgando.',
    'Sube las piernas hasta la altura de la cadera.',
    'Aprieta los glúteos y baja lento.',
  ],
  'smith-stiff-leg-deadlift': [
    'De pie, barra delante y piernas casi estiradas.',
    'Lleva la cadera atrás y baja con la espalda recta.',
    'Sube apretando los glúteos.',
  ],
  'barbell-glute-bridge': [
    'Acuéstate con la barra sobre la cadera.',
    'Sube la cadera empujando con los talones.',
    'Aprieta los glúteos un segundo y baja lento.',
  ],
  'single-leg-glute-bridge': [
    'Acuéstate, un pie apoyado y la otra pierna estirada.',
    'Sube la cadera sin que se ladee.',
    'Aprieta, baja lento y cambia.',
  ],
  'glute-kickback': [
    'Ponte a cuatro apoyos, espalda recta.',
    'Lleva una pierna atrás y arriba.',
    'Aprieta el glúteo, baja lento y cambia.',
  ],
  'donkey-calf-raise': [
    'Inclina el torso y apoya las puntas en el escalón.',
    'Sube los talones todo lo que puedas.',
    'Baja lento hasta estirar.',
  ],
  'db-standing-calf-raise': [
    'Apoya las puntas en un escalón, con la mancuerna en la mano.',
    'Sube los talones todo lo que puedas.',
    'Baja lento hasta estirar.',
  ],
  'reverse-crunch': [
    'Acuéstate con las rodillas dobladas en alto.',
    'Lleva las rodillas al pecho y despega la cadera.',
    'Baja lento, sin impulso.',
  ],
  'cable-woodchopper': [
    'De lado a la polea alta, brazos estirados.',
    'Baja en diagonal hacia la rodilla contraria.',
    'Gira con el torso, vuelve lento y cambia de lado.',
  ],
  'captains-chair-leg-raise': [
    'Apoya los antebrazos y pega la espalda.',
    'Sube las rodillas o las piernas al frente.',
    'Baja lento, sin balancearte.',
  ],
  'sit-up': [
    'Acuéstate con las rodillas dobladas y los pies fijos.',
    'Sube el torso apretando el abdomen.',
    'Baja lento, sin tirar del cuello.',
  ],
  'cable-russian-twist': [
    'Toma el agarre con las dos manos, brazos al frente.',
    'Gira el torso hacia el lado contrario a la polea.',
    'Vuelve lento y cambia de lado.',
  ],
  'weighted-side-bend': [
    'De pie, una mancuerna en un lado.',
    'Inclínate hacia ese lado, sin ir al frente.',
    'Sube apretando el costado y cambia.',
  ],
  'v-up': [
    'Acuéstate con brazos y piernas estirados.',
    'Sube tronco y piernas a la vez hasta tocarte los pies.',
    'Baja lento.',
  ],
  'oblique-crunch': [
    'Boca arriba, rodillas dobladas y manos junto a la cabeza.',
    'Sube un hombro hacia la rodilla contraria, sin tirar del cuello.',
    'Baja lento y cambia de lado.',
  ],
};
