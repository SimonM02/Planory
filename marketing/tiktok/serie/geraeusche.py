# Folge → (Satz, ab, Geräusch, Dauer oder 0 = bis Satzende, Lautstärke). „ab“ = Sekunden seit Satzbeginn oder (‘k’, n, +s) = ab der n-ten Einblendung
k=lambda n,p=0:('k',n,p)
G={
'02-leitung':[('a',.45,'bohrer',1.9,.3),('a',k(1,.5),'zisch',0,.6),('a',k(1,.55),'wasser',0,.38),('b',0,'tropfen',0,.4),('b',.05,'bums',0,.45),('b',k(1),'kling',0,.25),('c',0,'wasser',0,.34),('g',k(1),'plopp',0,.35),('g',k(1,.55),'plopp',0,.35),('g',k(1,1.05),'plopp',0,.35),('g',k(2,.5),'kling',0,.28),('p',.3,'kratz',0,.4),('p',k(1,.3),'kling',0,.3)],
'03-fensterangebot':[('a',.05,'papier',0,.35),('a',k(1),'kasse',0,.4),('b',.2,'kratz',0,.4),('b',.7,'kratz',0,.4),('d',k(1),'klopf',0,.5),('g',k(1,.35),'plopp',0,.35),('g',k(1,1.5),'kling',0,.28),('p',.35,'plopp',0,.45),('p',k(1,.2),'bums',0,.5),('p',k(1,.4),'kling',0,.3)],
'14-bank':[('a',.05,'papier',0,.35),('a',k(2),'bums',0,.6),('b',.05,'klopf',0,.45),('b',.27,'klopf',0,.45),('b',.49,'klopf',0,.45),('b',k(1),'wusch',0,.3),('b',k(1,.75),'papier',0,.4),('g',.7,'plopp',0,.35),('g',k(1),'klick',0,.6),('g',k(1,.8),'kling',0,.28),('p',.2,'tippen',.5,.5),('p',.55,'wusch',0,.4),('p',1.5,'kling',0,.32)],
}
