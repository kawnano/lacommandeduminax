-- Les compagnons du Bazar sont maintenant des personnages à part : les quatre qui étaient des figurines en petit
-- sont échangés, au même prix, chez ceux qui les avaient achetés ou les portent (src/lib/bazar.ts).
UPDATE "gain" SET "cle" = CASE "cle"
  WHEN 'achat:ours' THEN 'achat:fantome'
  WHEN 'achat:chat' THEN 'achat:pirate'
  WHEN 'achat:coureur' THEN 'achat:astronaute'
  WHEN 'achat:gobelin' THEN 'achat:dragon' END
WHERE "cle" IN ('achat:ours', 'achat:chat', 'achat:coureur', 'achat:gobelin');--> statement-breakpoint
UPDATE "progression" SET "compagnon" = CASE "compagnon"
  WHEN 'ours' THEN 'fantome'
  WHEN 'chat' THEN 'pirate'
  WHEN 'coureur' THEN 'astronaute'
  WHEN 'gobelin' THEN 'dragon' END
WHERE "compagnon" IN ('ours', 'chat', 'coureur', 'gobelin');
