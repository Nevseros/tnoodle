package org.worldcubeassociation.tnoodle.server

import com.itextpdf.kernel.pdf.PdfDocument
import com.itextpdf.kernel.pdf.PdfReader
import com.itextpdf.kernel.pdf.ReaderProperties
import com.itextpdf.kernel.pdf.canvas.parser.listener.LocationTextExtractionStrategy
import net.lingala.zip4j.ZipFile
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.worldcubeassociation.tnoodle.server.model.EventData
import org.worldcubeassociation.tnoodle.server.pdf.FmcCutoutSheet
import org.worldcubeassociation.tnoodle.server.pdf.FmcSolutionSheet
import org.worldcubeassociation.tnoodle.server.pdf.GeneralScrambleSheet
import org.worldcubeassociation.tnoodle.server.pdf.ScrambleSheet
import org.worldcubeassociation.tnoodle.server.pdf.engine.IText5Engine
import org.worldcubeassociation.tnoodle.server.pdf.engine.IText7Engine
import org.worldcubeassociation.tnoodle.server.wcif.WCIFDataBuilder
import org.worldcubeassociation.tnoodle.server.wcif.WCIFDataBuilder.pickWatermarkPhrase
import org.worldcubeassociation.tnoodle.server.wcif.model.Activity
import org.worldcubeassociation.tnoodle.server.wcif.model.ActivityCode
import org.worldcubeassociation.tnoodle.server.wcif.model.Competition
import org.worldcubeassociation.tnoodle.server.wcif.model.Event
import org.worldcubeassociation.tnoodle.server.wcif.model.Round
import org.worldcubeassociation.tnoodle.server.wcif.model.Room
import org.worldcubeassociation.tnoodle.server.wcif.model.Scramble
import org.worldcubeassociation.tnoodle.server.wcif.model.ScrambleSet
import org.worldcubeassociation.tnoodle.server.wcif.model.Schedule
import org.worldcubeassociation.tnoodle.server.wcif.model.Venue
import org.worldcubeassociation.tnoodle.server.wcif.model.extension.ExtraScrambleCountExtension
import org.worldcubeassociation.tnoodle.server.wcif.model.extension.FmcLanguagesExtension
import org.worldcubeassociation.tnoodle.server.wcif.model.extension.TNoodleStatusExtension
import java.io.ByteArrayInputStream
import java.nio.file.Files
import java.time.LocalDateTime
import java.util.Locale
import java.util.zip.ZipInputStream

class RussianLocalizationTest {
    private val ruLocale = WCIFDataBuilder.PDF_LOCALE

    @Test
    fun `russian activity titles use event names from site dictionary and em dash`() {
        assertEquals("Кубик 3x3x3 — Раунд 1 — Набор A", ActivityCode("333-r1-g1").compileTitleString(ruLocale))
        assertEquals("Кубик 3x3x3 — Раунд 1", ActivityCode("333-r1-g1").compileTitleString(ruLocale, includeGroupId = false))
        assertEquals("Раунд 1 — Набор A", ActivityCode("333-r1-g1").compileTitleString(ruLocale, includeEvent = false))
        assertEquals(
            "3x3x3 на количество ходов — Раунд 2 — Набор B — Попытка 3",
            ActivityCode("333fm-r2-g2-a3").compileTitleString(ruLocale)
        )
        assertEquals("Мульти-блайнд — Раунд 1", ActivityCode("333mbf-r1").compileTitleString(ruLocale, includeGroupId = false))

        assertEquals(
            "${EventData.THREE.description} Round 1 Scramble Set A",
            ActivityCode("333-r1-g1").compileTitleString(Locale.ENGLISH)
        )
        assertEquals("Round 1 Scramble Set A", ActivityCode("333-r1-g1").compileTitleString(Locale.ENGLISH, includeEvent = false))
    }

    @Test
    fun `all 18 event ids have russian descriptions matching cubingrf site`() {
        val expected = mapOf(
            "333" to "Кубик 3x3x3",
            "222" to "Кубик 2x2x2",
            "444" to "Кубик 4x4x4",
            "555" to "Кубик 5x5x5",
            "666" to "Кубик 6x6x6",
            "777" to "Кубик 7x7x7",
            "333bf" to "3x3x3 вслепую",
            "333fm" to "3x3x3 на количество ходов",
            "333oh" to "3x3x3 одной рукой",
            "clock" to "Clock",
            "fto" to "FTO",
            "minx" to "Мегаминкс",
            "pyram" to "Пираминкс",
            "skewb" to "Скьюб",
            "sq1" to "Square-1",
            "444bf" to "4x4x4 вслепую",
            "555bf" to "5x5x5 вслепую",
            "333mbf" to "Мульти-блайнд"
        )
        assertEquals(expected.keys, EventData.WCA_EVENTS.keys)
        for ((id, ruName) in expected) {
            val model = EventData.WCA_EVENTS.getValue(id)
            assertEquals(ruName, model.localizedDescription(ruLocale))
            assertEquals(model.description, model.localizedDescription(Locale.ENGLISH))
        }
    }

    @Test
    fun `russian general scramble sheet renders cyrillic header footer extra label and watermark in both engines`() {
        val compName = "Кубок Ёжика — Турнир Йошкар-Ола"
        val scrambles = EventData.THREE.scrambler.generateEfficientScrambles(7).map(::Scramble)
        val set = ScrambleSet(1, scrambles.take(5), scrambles.drop(5))
        val sheet = GeneralScrambleSheet(
            set,
            "TNoodle-RSF-1.3.1",
            compName,
            ActivityCode("333-r1-g1"),
            hasGroupId = true,
            locale = ruLocale,
            watermark = WCIFDataBuilder.WATERMARK_UNOFFICIAL
        )

        val pdf7 = IText7Engine.render(sheet.document)
        val text7 = extractText7(pdf7)
        assertTextContainsAll(
            text7,
            listOf(compName, "Кубик 3x3x3 — Раунд 1 — Набор A", "Запасные скрамблы", "Сгенерировано в TNoodle-RSF-1.3.1", "НЕОФИЦИАЛЬНО")
        )

        val pdf5 = IText5Engine.render(sheet.document)
        val text5 = extractText5(pdf5)
        assertTextContainsAll(
            text5,
            listOf(compName, "Кубик 3x3x3 — Раунд 1 — Набор A", "Запасные скрамблы", "Сгенерировано в TNoodle-RSF-1.3.1", "НЕОФИЦИАЛЬНО")
        )
    }

    @Test
    fun `all four watermark phrases are russian and render visibly`() {
        val phrases = listOf(
            Triple(TNoodleStatusExtension(isStaging = true, isManual = false, isSignedBuild = true, isAllowedVersion = true).pickWatermarkPhrase(), "ТЕСТОВАЯ", true),
            Triple(TNoodleStatusExtension(isStaging = false, isManual = false, isSignedBuild = false, isAllowedVersion = true).pickWatermarkPhrase(), "НЕОФИЦИАЛЬНО", true),
            Triple(TNoodleStatusExtension(isStaging = false, isManual = false, isSignedBuild = true, isAllowedVersion = false).pickWatermarkPhrase(), "УСТАРЕВШАЯ", true),
            Triple(TNoodleStatusExtension(isStaging = false, isManual = true, isSignedBuild = true, isAllowedVersion = true).pickWatermarkPhrase(), "РУЧНОЙ", true)
        )

        for ((phrase, expected, _) in phrases) {
            assertEquals(expected, phrase)
        }

        assertNull(
            TNoodleStatusExtension(isStaging = false, isManual = false, isSignedBuild = true, isAllowedVersion = true).pickWatermarkPhrase()
        )

        val scramble = Scramble(EventData.THREE.scrambler.generateEfficientScrambles(1).single())
        for (phrase in phrases.map { it.second }) {
            val doc = GeneralScrambleSheet(
                ScrambleSet(1, listOf(scramble), emptyList()),
                "TNoodle-RSF-1.3.1",
                "Тест",
                ActivityCode("333-r1-g1"),
                false,
                ruLocale,
                watermark = phrase
            ).document

            assertTextContainsAll(extractText7(IText7Engine.render(doc)), listOf(phrase))
            assertTextContainsAll(extractText5(IText5Engine.render(doc)), listOf(phrase))
        }
    }

    @Test
    fun `russian fmc sheets render cyrillic competition title rules and activity`() {
        val compName = "Чемпионат Ёлочки — Й"
        val scr = Scramble(EventData.THREE_FM.scrambler.generateEfficientScrambles(1).single())
        val code = ActivityCode("333fm-r1-g1-a1")

        val solution = FmcSolutionSheet(scr, 3, 1, compName, code, true, ruLocale)
        val solutionText = extractText7(IText7Engine.render(solution.document))
        assertTextContainsAll(
            solutionText,
            listOf(compName, "Сборка на количество ходов", "У вас есть 60 минут на поиск и запись решения.", "Скрамбл 1 из 3", "Раунд 1")
        )

        val cutout = FmcCutoutSheet(scr, 3, 1, compName, code, true, ruLocale)
        val cutoutText = extractText7(IText7Engine.render(cutout.document))
        assertTextContainsAll(cutoutText, listOf(compName, "Сборка на количество ходов", "Скрамбл 1 из 3"))
    }

    @Test
    fun `wcifToZip keeps folders and set filenames ascii english and preserves cyrillic global titles without stripDiacritics`() {
        val shortName = "Кубок Ёжика — Йошкар-Ола"
        val threeScrambles = EventData.THREE.scrambler.generateEfficientScrambles(14).map(::Scramble)
        val setA = ScrambleSet(1, threeScrambles.subList(0, 5), threeScrambles.subList(10, 12))
        val setB = ScrambleSet(2, threeScrambles.subList(5, 10), threeScrambles.subList(12, 14))

        val fmcScrambles = EventData.THREE_FM.scrambler.generateEfficientScrambles(3).map(::Scramble)
        val fmcSet = ScrambleSet(3, fmcScrambles, emptyList())

        val mbldScramble = Scramble((0 until 2).joinToString("\n") { EventData.THREE_MULTI_BLD.scrambler.generateEfficientScrambles(1).single() })
        val mbldSet = ScrambleSet(4, listOf(mbldScramble), emptyList())

        val extraExt = ExtraScrambleCountExtension(extraAttempts = 2).build()

        val schedule = Schedule(
            numberOfDays = 1,
            venues = listOf(
                Venue(
                    id = 1,
                    name = "Зал Ё",
                    timezone = "Europe/Moscow",
                    rooms = listOf(
                        Room(
                            id = 1,
                            name = "Комната 1",
                            activities = listOf(
                                Activity(1, ActivityCode("333-r1-g1"), "2026-12-01T10:00:00+03:00", scrambleSetId = 1),
                                Activity(2, ActivityCode("333-r1-g2"), "2026-12-01T11:00:00+03:00", scrambleSetId = 2),
                                Activity(3, ActivityCode("333fm-r1-g1"), "2026-12-01T12:00:00+03:00", scrambleSetId = 3),
                                Activity(4, ActivityCode("333mbf-r1-g1"), "2026-12-01T13:00:00+03:00", scrambleSetId = 4)
                            )
                        )
                    )
                )
            )
        )

        val wcif = Competition(
            id = "KubokEzhikaTest",
            name = shortName,
            shortName = shortName,
            persons = emptyList(),
            events = listOf(
                Event(
                    "333",
                    listOf(
                        Round("333-r1", "a", scrambleSetCount = 2, scrambleSets = listOf(setA, setB), extensions = listOf(extraExt))
                    )
                ),
                Event(
                    "333fm",
                    listOf(Round("333fm-r1", "m", scrambleSetCount = 1, scrambleSets = listOf(fmcSet))),
                    extensions = listOf(FmcLanguagesExtension(listOf("de", "en")).build())
                ),
                Event(
                    "333mbf",
                    listOf(Round("333mbf-r1", "3", scrambleSetCount = 1, scrambleSets = listOf(mbldSet)))
                )
            ),
            schedule = schedule,
            extensions = listOf(
                TNoodleStatusExtension(isStaging = false, isManual = false, isSignedBuild = true, isAllowedVersion = true).build()
            )
        )

        val zipArchive = WCIFDataBuilder.wcifToZip(
            wcif = wcif,
            pdfPassword = "pdfSecret",
            versionTag = "TNoodle-RSF-1.3.1",
            locale = ruLocale,
            generationDate = LocalDateTime.of(2026, 12, 1, 9, 0),
            generationUrl = "http://localhost:8000/scrambles/zip"
        )

        val zipBytes = zipArchive.compress("zipSecret")
        val tmp = Files.createTempFile("tnoodle-ru-test", ".zip").toFile()
        try {
            tmp.writeBytes(zipBytes)
            ZipFile(tmp, "zipSecret".toCharArray()).use { zipFile ->
                val headers = zipFile.fileHeaders
                val names = headers.map { it.fileName }

                assertTrue(names.any { it == "Printing/Scramble Sets/3x3x3 Round 1 Scramble Set A.pdf" }, "Expected English set A pdf, got: $names")
                assertTrue(names.any { it == "Printing/Scramble Sets/3x3x3 Round 1 Scramble Set B.pdf" }, "Expected English set B pdf, got: $names")

                val expectedGlobalPdf = "Printing/$shortName - All Scrambles.pdf"
                val globalOrderedPdf = "Printing/Ordered Scrambles/$shortName - Ordered Scrambles.pdf"
                val printingSetAndFixedEntries = names.filter {
                    it.startsWith("Printing/") && it !in setOf(expectedGlobalPdf, globalOrderedPdf)
                }
                assertTrue(printingSetAndFixedEntries.isNotEmpty())
                for (entry in printingSetAndFixedEntries) {
                    assertTrue(entry.all { it.code < 128 }, "Printing set/fixed entry must be pure ASCII: $entry")
                    assertFalse("Ё" in entry || "Й" in entry)
                }

                assertTrue(names.any { it.startsWith("Printing/Ordered Scrambles/") }, "Ordered Scrambles folder should exist: $names")

                assertTrue(expectedGlobalPdf in names, "Global PDF title lost Ё/Й: $names")
                assertTrue(globalOrderedPdf in names, "Global ordered PDF title lost Ё/Й: $names")
                assertTrue("Interchange/$shortName.json" in names, "Interchange json lost Ё/Й: $names")
                assertTrue("$shortName - Computer Display PDFs.zip" in names, "Computer Display zip lost Ё/Й: $names")
                assertTrue("Interchange/txt/3x3x3 Round 1 Scramble Set A.txt" in names, "Interchange txt set names should be English")

                val setHeader = headers.first { it.fileName == "Printing/Scramble Sets/3x3x3 Round 1 Scramble Set A.pdf" }
                val pdfBytes = zipFile.getInputStream(setHeader).readBytes()
                val reader = PdfDocument(PdfReader(ByteArrayInputStream(pdfBytes), ReaderProperties().setPassword("pdfSecret".toByteArray())))
                try {
                    val pageText = com.itextpdf.kernel.pdf.canvas.parser.PdfTextExtractor.getTextFromPage(
                        reader.getFirstPage(),
                        LocationTextExtractionStrategy()
                    )
                    assertTextContainsAll(pageText, listOf(shortName, "Кубик 3x3x3 — Раунд 1 — Набор A", "Запасные скрамблы", "Сгенерировано в"))
                } finally {
                    reader.close()
                }

                val innerHeader = headers.first { it.fileName == "$shortName - Computer Display PDFs.zip" }
                val innerBytes = zipFile.getInputStream(innerHeader).readBytes()
                val innerNames = mutableListOf<String>()
                ZipInputStream(ByteArrayInputStream(innerBytes)).use { zin ->
                    var entry = zin.nextEntry
                    while (entry != null) {
                        innerNames.add(entry.name)
                        entry = zin.nextEntry
                    }
                }
                assertTrue(innerNames.isNotEmpty())
                for (innerName in innerNames) {
                    assertTrue(innerName.all { it.code < 128 }, "Computer display inner pdf filename must be ASCII: $innerName")
                }
            }
        } finally {
            tmp.delete()
        }
    }

    private fun extractText7(bytes: ByteArray): String {
        val doc = PdfDocument(PdfReader(ByteArrayInputStream(bytes)))
        try {
            return (1..doc.numberOfPages).joinToString("\n") { pageNum ->
                com.itextpdf.kernel.pdf.canvas.parser.PdfTextExtractor.getTextFromPage(
                    doc.getPage(pageNum),
                    LocationTextExtractionStrategy()
                )
            }
        } finally {
            doc.close()
        }
    }

    private fun extractText5(bytes: ByteArray): String {
        val reader = com.itextpdf.text.pdf.PdfReader(bytes)
        try {
            return (1..reader.numberOfPages).joinToString("\n") { pageNum ->
                com.itextpdf.text.pdf.parser.PdfTextExtractor.getTextFromPage(
                    reader,
                    pageNum,
                    com.itextpdf.text.pdf.parser.LocationTextExtractionStrategy()
                )
            }
        } finally {
            reader.close()
        }
    }

    private fun assertTextContainsAll(text: String, expectedFragments: List<String>) {
        val compactText = text.filterNot { it.isWhitespace() }
        for (fragment in expectedFragments) {
            val compactFragment = fragment.filterNot { it.isWhitespace() }
            if (compactFragment !in compactText) {
                val dumpDir = java.nio.file.Paths.get("build", "ru-text-dumps")
                Files.createDirectories(dumpDir)
                Files.write(dumpDir.resolve("dump-${System.nanoTime()}.txt"), text.toByteArray(Charsets.UTF_8))
            }
            assertTrue(
                compactFragment in compactText,
                "Expected fragment missing from extracted PDF text (dump saved in build/ru-text-dumps): fragment codepoints=${fragment.map { it.code }}"
            )
        }
    }
}
